import { Data, Effect } from "effect";
import { t } from "@/lib/i18n";
import type { SoundResult } from "@/shared/ipc";
import { type PromptAsset, promptAssetOf } from "@/shared/library";
import { listAssets } from "./library";

export interface TurnAction {
  assets: readonly PromptAsset[];
  prompt: string;
}

export class TurnActionError extends Data.TaggedError("TurnActionError")<{
  message: string;
}> {}

export function prepareSoundUse(result: SoundResult) {
  return listAssets.pipe(
    Effect.flatMap((assets) => {
      const asset = assets.find(
        (item) =>
          item.source?.provider === "elevenlabs" &&
          item.source.id === result.operationId
      );
      if (asset === undefined) {
        return Effect.fail(
          new TurnActionError({
            message: t(
              "This sound is no longer in the library. Regenerate it to create a new version."
            ),
          })
        );
      }
      return Effect.succeed({
        assets: [promptAssetOf(asset)],
        prompt:
          result.request.kind === "music"
            ? t(
                "Use [Asset #1] as music in this video. Adjust its timing and volume to suit the video."
              )
            : t(
                "Use [Asset #1] as a sound effect in this video. Place it where it fits the scene and adjust its timing and volume to suit the video."
              ),
      } satisfies TurnAction);
    })
  );
}

export function regenerateSoundPrompt({ asset, request }: SoundResult): string {
  const connection =
    asset.source?.provider === "elevenlabs"
      ? asset.source.connectionName
      : "ElevenLabs";
  return [
    t(
      "Generate a new version of the {0} “{1}” using my {2} connection (ElevenLabs, {3}).",
      request.kind === "music" ? "music" : "sound effect",
      request.name,
      connection,
      request.connectionId
    ),
    t("Description: {0}", request.text),
    t(
      "Duration: {0}",
      request.durationSeconds === null
        ? "Automatic"
        : `${request.durationSeconds} seconds`
    ),
    t("Format: {0}", request.format),
    ...(request.kind === "music"
      ? [t("Instrumental only: {0}", request.forceInstrumental ? "yes" : "no")]
      : []),
  ].join("\n");
}
