import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { LoggingInterceptor } from './common/interceptor/logging.interceptor.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalPipes(new ValidationPipe());
  app.setGlobalPrefix("api/v1");
  await app.listen(process.env.PORT ?? 3000,()=>{
    console.log(`Server Is Running On Port ${process.env.PORT ?? 3000}`)
  });
}
await bootstrap();
