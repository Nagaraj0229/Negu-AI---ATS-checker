import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query, Req, UseFilters, UseGuards, UseInterceptors, BadRequestException } from "@nestjs/common";
import { ApiBody, ApiOperation, ApiTags } from "@nestjs/swagger";
import { FactCategorySchema } from "@negu/contracts";
import { AuthGuard } from "../auth/auth.guard.js";
import { CsrfGuard } from "../auth/csrf.guard.js";
import { PrivateResumeResponse, SafeResumeErrors } from "../resumes/resumes.controller.js";
import { CandidateService } from "./candidate.service.js";

type AuthRequest = { auth: { userId: string } };
const stringField = { type: "string" as const };
const factProperties = { category: { type: "string" as const, enum: [...FactCategorySchema.options] },
  value: { ...stringField, maxLength: 4000 }, details: { type: "object" as const, additionalProperties: stringField } };
const versionProperties = { title: stringField, description: stringField, text: stringField,
  factIds: { type: "array" as const, items: stringField } };

@ApiTags("candidate-profile")
@Controller("candidate-profile")
@UseGuards(AuthGuard)
@UseInterceptors(PrivateResumeResponse)
@UseFilters(SafeResumeErrors)
export class CandidateController {
  constructor(private readonly service: CandidateService) {}
  @Get() @ApiOperation({ summary: "Get or initialize your candidate profile" }) profile(@Req() r: AuthRequest) { return this.service.getProfile(r.auth.userId); }
  @Patch() @UseGuards(CsrfGuard) @ApiBody({ schema: { type: "object", properties: { displayName: { type: "string", nullable: true } }, required: ["displayName"] } })
  update(@Req() r: AuthRequest, @Body() body: unknown) { return this.service.updateProfile(r.auth.userId, body); }
  @Get("facts") facts(@Req() r: AuthRequest) { return this.service.listFacts(r.auth.userId); }
  @Post("facts") @UseGuards(CsrfGuard) @ApiBody({ schema: { type: "object", properties: factProperties, required: ["category", "value"] } })
  create(@Req() r: AuthRequest, @Body() body: unknown) { return this.service.createFact(r.auth.userId, body); }
  @Patch("facts/:id") @UseGuards(CsrfGuard) @ApiBody({ schema: { type: "object", properties: factProperties } })
  edit(@Req() r: AuthRequest, @Param("id") id: string, @Body() body: unknown) { return this.service.updateFact(r.auth.userId, id, body); }
  @Post("facts/:id/confirm") @UseGuards(CsrfGuard)
  confirm(@Req() r: AuthRequest, @Param("id") id: string) { return this.service.reviewFact(r.auth.userId, id, true); }
  @Post("facts/:id/reject") @UseGuards(CsrfGuard)
  reject(@Req() r: AuthRequest, @Param("id") id: string) { return this.service.reviewFact(r.auth.userId, id, false); }
  @Get("facts/:id/sources")
  sources(@Req() r: AuthRequest, @Param("id") id: string) { return this.service.sources(r.auth.userId, id); }
  @Post("imports/:resumeId") @UseGuards(CsrfGuard)
  import(@Req() r: AuthRequest, @Param("resumeId") id: string) { return this.service.importFacts(r.auth.userId, id); }
}

@ApiTags("resume-versions")
@Controller("resumes/:resumeId/versions")
@UseGuards(AuthGuard)
@UseInterceptors(PrivateResumeResponse)
@UseFilters(SafeResumeErrors)
export class VersionsController {
  constructor(private readonly service: CandidateService) {}
  @Get() list(@Req() r: AuthRequest, @Param("resumeId") id: string) { return this.service.listVersions(r.auth.userId, id); }
  @Post("initialize") @UseGuards(CsrfGuard) @HttpCode(200)
  initialize(@Req() r: AuthRequest, @Param("resumeId") id: string) { return this.service.initialize(r.auth.userId, id); }
  @Get("compare") compare(@Req() r: AuthRequest, @Param("resumeId") id: string, @Query("from") from: string, @Query("to") to: string) {
    if (!from || !to || from.length > 100 || to.length > 100) throw new BadRequestException("Two version IDs are required.");
    return this.service.compare(r.auth.userId, id, from, to);
  }
  @Post() @UseGuards(CsrfGuard) @ApiBody({ schema: { type: "object", properties: versionProperties, required: ["title", "text"] } })
  create(@Req() r: AuthRequest, @Param("resumeId") id: string, @Body() body: unknown) { return this.service.createVersion(r.auth.userId, id, body); }
  @Patch("active") @UseGuards(CsrfGuard) @ApiBody({ schema: { type: "object", properties: { versionId: stringField }, required: ["versionId"] } })
  active(@Req() r: AuthRequest, @Param("resumeId") id: string, @Body() body: unknown) { return this.service.setActive(r.auth.userId, id, body); }
  @Get(":versionId") detail(@Req() r: AuthRequest, @Param("resumeId") id: string, @Param("versionId") v: string) { return this.service.getVersion(r.auth.userId, id, v); }
  @Post(":versionId/restore") @UseGuards(CsrfGuard) @ApiBody({ schema: { type: "object", properties: { title: stringField, description: stringField }, required: ["title"] } })
  restore(@Req() r: AuthRequest, @Param("resumeId") id: string, @Param("versionId") v: string, @Body() body: unknown) { return this.service.restore(r.auth.userId, id, v, body); }
}
