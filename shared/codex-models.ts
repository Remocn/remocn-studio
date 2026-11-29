import { Schema } from "effect";

export const CodexModel = Schema.Struct({
  label: Schema.NonEmptyString,
  value: Schema.NonEmptyString,
});

export const CodexModels = Schema.Struct({
  defaultModel: Schema.NullOr(Schema.String),
  models: Schema.Array(CodexModel),
});

export type CodexModels = (typeof CodexModels)["Type"];
