import { ApiBody } from "@nestjs/swagger";
import { SchemaObject } from "@nestjs/swagger/dist/interfaces/open-api-spec.interface";
import { z } from "zod";
export const BodySpec = (schema: z.ZodType) =>
  ApiBody({
    schema: z.toJSONSchema(schema, {
      io: "input",
      target: "openapi-3.0",
    }) as SchemaObject,
  });
