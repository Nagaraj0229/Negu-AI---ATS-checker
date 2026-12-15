import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { DocumentProcessor } from "./processor.service.js";
import { ProcessingService } from "./processing.service.js";
import { ResumesController } from "./resumes.controller.js";
import { ResumesService } from "./resumes.service.js";
import { LocalResumeStorage, ResumeStorage } from "./storage.service.js";

@Module({ imports: [AuthModule], controllers: [ResumesController],
  providers: [ResumesService, DocumentProcessor, ProcessingService, { provide: ResumeStorage, useClass: LocalResumeStorage }] })
export class ResumesModule {}
