import { Injectable } from "@nestjs/common";
import sharp from "sharp";
import { Invalid } from "../../common/errors/invalid";
import { PrismaService, Tx } from "../../database/prisma.service";
@Injectable()
export class PhotosService {
  constructor(private db: PrismaService) {}
  async decode(files: Express.Multer.File[]) {
    const photos: { mime: string; bytes: Uint8Array<ArrayBuffer> }[] = [];
    for (const file of files) {
      try {
        const input = sharp(file.buffer, {
          limitInputPixels: 40000000,
          failOn: "warning",
        });
        const { format } = await input.metadata();
        if (
          (format !== "png" && format !== "jpeg") ||
          file.mimetype !== "image/" + format
        )
          throw new Error();
        const bytes = await input.rotate().toFormat(format).toBuffer();
        if (bytes.length > 10485760) throw new Error();
        photos.push({ mime: file.mimetype, bytes: Uint8Array.from(bytes) });
      } catch {
        throw new Invalid("Можно загрузить JPEG или PNG до 10 МБ", "photos");
      }
    }
    return photos;
  }
  async save(
    tx: Tx,
    stockId: number,
    replace: boolean,
    photos: Awaited<ReturnType<PhotosService["decode"]>>,
  ) {
    if (replace) await tx.photo.deleteMany({ where: { stockId } });
    if (photos.length)
      await tx.photo.createMany({
        data: photos.map((photo) => ({ ...photo, stockId })),
      });
  }
  async photo(id: number) {
    return this.db.photo.findUniqueOrThrow({ where: { id } });
  }
}
