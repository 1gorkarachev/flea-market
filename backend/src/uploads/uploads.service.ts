import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { extname } from 'path';

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicUrlBase: string;

  constructor(private readonly configService: ConfigService) {
    const endpoint = this.configService.get<string>('S3_ENDPOINT')!;
    this.bucket = this.configService.get<string>('S3_BUCKET')!;

    this.client = new S3Client({
      endpoint: `https://${endpoint}`,
      region: this.configService.get<string>('S3_REGION'),
      credentials: {
        accessKeyId: this.configService.get<string>('S3_ACCESS_KEY_ID')!,
        secretAccessKey: this.configService.get<string>('S3_SECRET_ACCESS_KEY')!,
      },
      forcePathStyle: false,
      // Selectel (как и большинство S3-совместимых провайдеров) не поддерживает
      // CRC32-чексуммы, которые AWS SDK v3 добавляет к запросам по умолчанию —
      // из-за этого подпись запроса не сходится и приходит "Access Denied".
      requestChecksumCalculation: 'WHEN_REQUIRED',
    });

    // Публичный домен контейнера Selectel (не совпадает с S3-эндпоинтом и
    // именем бакета — берётся из настроек контейнера в панели Selectel).
    this.publicUrlBase = this.configService.get<string>('S3_PUBLIC_URL')!;
  }

  async uploadImage(file: Express.Multer.File): Promise<string> {
    const key = `products/${randomUUID()}${extname(file.originalname).toLowerCase()}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    return `${this.publicUrlBase}/${key}`;
  }

  // Удаляет только объекты, реально загруженные через uploadImage (лежащие в
  // нашем бакете) — картинки, добавленные вручную по внешней ссылке, не трогаем.
  async deleteImages(urls: string[]): Promise<void> {
    const keys = urls
      .filter((url) => url.startsWith(`${this.publicUrlBase}/`))
      .map((url) => url.slice(this.publicUrlBase.length + 1));

    await Promise.allSettled(
      keys.map(async (key) => {
        try {
          await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
        } catch (error) {
          this.logger.warn(`Не удалось удалить ${key} из S3: ${error}`);
        }
      }),
    );
  }
}
