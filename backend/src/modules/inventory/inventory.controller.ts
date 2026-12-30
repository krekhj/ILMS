import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { ApiConsumes, ApiQuery } from "@nestjs/swagger";
import { Response } from "express";
import { Principal } from "../../common/auth/principal";
import { Actor, Writers } from "../../common/decorators/access";
import { BodySpec } from "../../common/decorators/body-spec";
import { id } from "../../common/validation/fields";
import { PhotosService } from "../photos/photos.service";
import { unpack, upload } from "./dto/multipart";
import { change, initial } from "./dto/stock-command";
import { stockQuery } from "./dto/stock-query";
import { InventoryService } from "./inventory.service";
@Controller("stocks")
export class InventoryController {
  constructor(
    private service: InventoryService,

    private photos: PhotosService,
  ) {}
  @Get()
  @ApiQuery({ name: "from", required: false })
  @ApiQuery({ name: "to", required: false })
  @ApiQuery({ name: "stale", required: false })
  list(@Query() q: unknown, @Actor() user: Principal) {
    return this.service.list(stockQuery.parse(q), user);
  }
  @Get(":id") get(@Param("id", ParseIntPipe) key: number) {
    return this.service.detail(id.parse(key));
  }
  @Get("photos/:id") async photo(
    @Param("id", ParseIntPipe) key: number,
    @Res() res: Response,
  ) {
    const photo = await this.photos.photo(id.parse(key));
    res
      .type(photo.mime)
      .set("Cache-Control", "private, no-store")
      .send(Buffer.from(photo.bytes));
  }
  @Writers()
  @Post()
  @UseInterceptors(upload)
  @ApiConsumes("application/json", "multipart/form-data")
  @BodySpec(initial)
  add(
    @Actor() user: Principal,
    @Body() body: unknown,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    return this.service.write(user, initial.parse(unpack(body)), files);
  }
  @Writers()
  @Post(":id")
  @UseInterceptors(upload)
  @ApiConsumes("application/json", "multipart/form-data")
  @BodySpec(change)
  update(
    @Actor() user: Principal,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    return this.service.write(
      user,
      change.parse(unpack(body)),
      files,
      id.parse(key),
    );
  }
}
