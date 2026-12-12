import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { ProjectsService } from './projects.service.js';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard.js';

interface AuthenticatedRequest extends Request {
    user: {
        id: string;
        email?: string;
    };
}

@UseGuards(SupabaseAuthGuard)
@Controller('api/projects')
export class ProjectsController {
    constructor(
        private readonly projectsService: ProjectsService,
    ) {}

    @Get()
    findAll(@Req() request: AuthenticatedRequest) {
        return this.projectsService.findAll(request.user.id);
    }

    @Get(':id')
    findOne(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.projectsService.findOne(
            id,
            request.user.id,
        );
    }

    @Post()
    create(
        @Body() dto: CreateProjectDto,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.projectsService.create(
            dto,
            request.user.id,
        );
    }

    @Patch(':id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateProjectDto,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.projectsService.update(
            id,
            dto,
            request.user.id,
        );
    }

    @Delete(':id')
    remove(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.projectsService.remove(
            id,
            request.user.id,
        );
    }
}
