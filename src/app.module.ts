import { Global, Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { userModule } from './modules/user/user.module.js';
import { brandModule } from './modules/brands/brand.module.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { ConfigModule } from '@nestjs/config';
import { MailModule, SmtpTransport } from '@nestjs/mail';
import { SecurityService } from './security/security.services.js';
import { CategoryModule } from './modules/category/category.module.js';
import { ProductModule } from './modules/product/product.module.js';
import { CartModule } from './modules/cart/cart.module.js';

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
    MailModule.forRootAsync({
      useFactory: () => ({
        // Gmail needs an App Password in EMAIL_PASSWORD, not the account password
        transport: new SmtpTransport({
          host: 'smtp.gmail.com',
          port: 465,
          auth: {
            user: process.env.EMAIL_ADDRESS!,
            pass: process.env.EMAIL_PASSWORD!,
          },
        }),
        from: { name: 'Ecommerce', address: process.env.EMAIL_ADDRESS! },
      }),
    }),
    userModule,
    brandModule,
    CategoryModule,
    ProductModule,
    CartModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    SecurityService,
  ],
})
export class AppModule {}
