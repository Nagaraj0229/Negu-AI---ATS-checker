import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req, Res, StreamableFile,
  UploadedFile, UseGuards, UseInterceptors, BadRequestException, Catch, ExceptionFilter, ArgumentsHost, HttpException, Injectable, NestInterceptor, ExecutionContext, CallHandler, UseFilters } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { IsString, Length } from "class-validator";
import { AuthGuard } from "../auth/auth.guard.js";
import { CsrfGuard } from "../auth/csrf.guard.js";
import { maxPages, maxUploadBytes, positiveSetting } from "./processor.service.js";
import { ResumesService, UploadedDocument } from "./resumes.service.js";

type AuthRequest = { auth: { userId: string } };
type Response = { setHeader(name: string, value: string): void };
class RenameDto {
  @IsString() @Length(1, 160) name!: string;
}

@Injectable()
export class PrivateResumeResponse implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    context.switchToHttp().getResponse<{ setHeader(name: string, value: string): void }>()
      .setHeader("Cache-Control", "private, no-store");
    return next.handle();
  }
}

@Catch()
export class SafeResumeErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<{ status(code: number): { json(body: unknown): void } }>();
    if (error instanceof HttpException) {
      const body = error.getResponse();
      response.status(error.getStatus()).json(typeof body === "string" ? { message: body } : body);
    } else {
      response.status(500).json({ message: "The resume operation could not be completed." });
    }
  }
}

@ApiTags("resumes")
@Controller("resumes")
@UseGuards(AuthGuard)
@UseInterceptors(PrivateResumeResponse)
@UseFilters(SafeResumeErrors)
export class ResumesController {
  constructor(private readonly resumes: ResumesService) {}
  @Post()
  @UseGuards(CsrfGuard)
  @Throttle({ default: { limit: positiveSetting("RESUME_UPLOADS_PER_MINUTE", 5, 100), ttl: 60_000 } })
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: maxUploadBytes(), files: 1, fields: 0, parts: 2 } }))
  @ApiConsumes("multipart/form-data")
  @ApiBody({ schema: { type: "object", properties: { file: { type: "string", format: "binary" } } } })
  @ApiOperation({ summary: "Upload and queue a private resume" })
  upload(@Req() req: AuthRequest, @UploadedFile() file?: UploadedDocument) { return this.resumes.upload(req.auth.userId, file); }
  @Get()
  list(@Req() req: AuthRequest, @Query("page") page = "1", @Query("limit") limit = "20") {
    const p = Number(page), l = Number(limit);
    if (!Number.isInteger(p) || p < 1 || p > 100000 || !Number.isInteger(l) || l < 1 || l > 100) {
      throw new BadRequestException("Invalid pagination.");
    }
    return this.resumes.list(req.auth.userId, p, l);
  }
  @Get("limits") limits() { return { maxBytes: maxUploadBytes(), maxPages: maxPages() }; }
  @Get(":id") detail(@Req() req: AuthRequest, @Param("id") id: string) { return this.resumes.detail(req.auth.userId, id); }
  @Get(":id/status") status(@Req() req: AuthRequest, @Param("id") id: string) {
    return this.resumes.detail(req.auth.userId, id).then(r => ({ status: r.status, errorCode: r.errorCode }));
  }
  @Get(":id/text") text(@Req() req: AuthRequest, @Param("id") id: string) { return this.resumes.text(req.auth.userId, id); }
  @Get(":id/file")
  async file(@Req() req: AuthRequest, @Param("id") id: string, @Res({ passthrough: true }) res: Response) {
    const file = await this.resumes.original(req.auth.userId, id);
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + encodeURIComponent(file.name).replace(/'/g, "%27"));
    return new StreamableFile(file.stream, { type: file.mime });
  }
  @Patch(":id") @UseGuards(CsrfGuard)
  rename(@Req() req: AuthRequest, @Param("id") id: string, @Body() body: RenameDto) {
    if (!body.name.trim()) throw new BadRequestException("Name cannot be blank.");
    return this.resumes.rename(req.auth.userId, id, body.name);
  }
  @Post(":id/retry") @UseGuards(CsrfGuard)
  retry(@Req() req: AuthRequest, @Param("id") id: string) { return this.resumes.retry(req.auth.userId, id); }
  @Delete(":id") @UseGuards(CsrfGuard) @HttpCode(204)
  delete(@Req() req: AuthRequest, @Param("id") id: string) { return this.resumes.delete(req.auth.userId, id); }
}
