import { Global, Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { userModule } from './modules/user/user.module.js';
import { brandModule } from './modules/brands/brand.module.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ConfigModule } from '@nestjs/config';
import { SecurityService } from './security/security.services.js';
import { createClient } from 'redis';
import { CategoryModule } from './modules/category/category.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env', '.env.development', '.env.production'],
      isGlobal: true,
    }),
    MongooseModule.forRoot(process.env.DB_URL!, {
      serverSelectionTimeoutMS: 5000,
      onConnectionCreate: (connection: Connection) => {
        connection.on('connected', () =>
          console.log('DB Connected Successfully'),
        );
        connection.on('open', () => console.log('open'));
        connection.on('error', (error: any) =>
          console.log(error, 'disconnected'),
        );

        return connection;
      },
    }),
    userModule,
    brandModule,
    CategoryModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    SecurityService,
  ],
})
export class AppModule {}
