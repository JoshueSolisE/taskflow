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
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';
import { SupabaseAuthGuard } from '../auth/supabase-auth.guard.js';

interface AuthenticatedRequest extends Request {
    user: {
        id: string;
        email?: string;
    };
}

@UseGuards(SupabaseAuthGuard)
@Controller()
export class TasksController {
    constructor(
        private readonly tasksService: TasksService,
    ) {}

    @Get('api/projects/:projectId/tasks')
    findByProject(
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.tasksService.findByProject(
            projectId,
            request.user.id,
        );
    }

    @Post('api/projects/:projectId/tasks')
    create(
        @Param('projectId', ParseUUIDPipe) projectId: string,
        @Body() dto: CreateTaskDto,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.tasksService.create(
            projectId,
            dto,
            request.user.id,
        );
    }

    @Patch('api/tasks/:id')
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateTaskDto,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.tasksService.update(
            id,
            dto,
            request.user.id,
        );
    }

    @Delete('api/tasks/:id')
    remove(
        @Param('id', ParseUUIDPipe) id: string,
        @Req() request: AuthenticatedRequest,
    ) {
        return this.tasksService.remove(
            id,
            request.user.id,
        );
    }
}
