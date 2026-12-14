import { Module } from '@nestjs/common';
import { TransportsController } from './transports.controller.js';
import { TransportsService } from './transports.service.js';

@Module({ controllers: [TransportsController], providers: [TransportsService] })
export class TransportsModule {}
