import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { CandidateController, VersionsController } from "./candidate.controller.js";
import { CandidateService } from "./candidate.service.js";
@Module({ imports: [AuthModule], controllers: [CandidateController, VersionsController], providers: [CandidateService] })
export class CandidateModule {}
