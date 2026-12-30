import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  SetMetadata,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { Response } from "express";
import { Authed } from "../../common/auth/principal";
import { BodySpec } from "../../common/decorators/body-spec";
import { AuthService } from "./auth.service";
import { credentials } from "./dto/credentials";
const cookie = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.COOKIE_SECURE === "true",
  path: "/api",
};
@ApiTags("Identity")
@Controller()
export class AuthController {
  constructor(private service: AuthService) {}
  @SetMetadata("public", true)
  @Post("auth/login")
  @BodySpec(credentials)
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.service.login(credentials.parse(body));
    res.cookie("session", result.token, cookie);
    return result.user;
  }
  @Get("auth/me") me(@Req() req: Authed) {
    return req.actor;
  }
  @Post("auth/logout") async logout(
    @Req() req: Authed,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.service.logout(req.sid);
    res.clearCookie("session", cookie);
    return { ok: true };
  }
}
