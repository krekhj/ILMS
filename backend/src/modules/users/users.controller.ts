import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Principal } from "../../common/auth/principal";
import { Actor, Roles } from "../../common/decorators/access";
import { BodySpec } from "../../common/decorators/body-spec";
import { id } from "../../common/validation/fields";
import { createUser, updateUser } from "./dto/user";
import { UsersService } from "./users.service";
@ApiTags("Identity")
@Controller()
export class UsersController {
  constructor(private service: UsersService) {}
  @Roles("ADMIN") @Get("users") list() {
    return this.service.list();
  }
  @Roles("ADMIN")
  @Post("users")
  @BodySpec(createUser)
  create(@Actor() user: Principal, @Body() body: unknown) {
    return this.service.save(user, createUser.parse(body));
  }
  @Roles("ADMIN")
  @Put("users/:id")
  @BodySpec(updateUser)
  update(
    @Actor() user: Principal,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
  ) {
    return this.service.save(user, updateUser.parse(body), id.parse(key));
  }
}
