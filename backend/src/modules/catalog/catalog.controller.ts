import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from "@nestjs/common";
import { z } from "zod";
import { Principal } from "../../common/auth/principal";
import { Actor, Writers } from "../../common/decorators/access";
import { BodySpec } from "../../common/decorators/body-spec";
import { Invalid } from "../../common/errors/invalid";
import { id, revision } from "../../common/validation/fields";
import { CatalogService } from "./catalog.service";
import { entries } from "./dto/entry";
@Writers()
@Controller("catalog")
export class CatalogController {
  constructor(private service: CatalogService) {}
  @Get() list() {
    return this.service.list();
  }
  @Post() @BodySpec(entries) add(
    @Actor() user: Principal,
    @Body() body: unknown,
  ) {
    return this.service.save(user, entries.parse(body));
  }
  @Put(":type/:id") @BodySpec(entries) edit(
    @Actor() user: Principal,
    @Param("type") type: string,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
  ) {
    const entry = entries.parse(body);
    if (type !== entry.type) throw new Invalid("Проверьте тип записи");
    return this.service.save(user, entry, id.parse(key));
  }
  @Delete(":type/:id") @BodySpec(revision) remove(
    @Actor() user: Principal,
    @Param("type") type: string,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
  ) {
    return this.service.remove(
      user,
      z.enum(["suppliers", "loading", "delivery", "crops"]).parse(type),
      id.parse(key),
      revision.parse(body).version,
    );
  }
}
