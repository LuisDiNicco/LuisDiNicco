// Renders the trophy card with the source of ryo-ma/github-profile-trophy,
// using the same parameters its web API applies to
// ?username=...&theme=tokyonight&column=8
// The source is checked out into ./trophy-src by the workflow.
import { Card } from "../../trophy-src/src/card.ts";
import { COLORS } from "../../trophy-src/src/theme.ts";
import { CONSTANTS } from "../../trophy-src/src/utils.ts";
import { GithubApiService } from "../../trophy-src/src/Services/GithubApiService.ts";
import { ServiceError } from "../../trophy-src/src/Types/index.ts";

const [username, outputPath] = Deno.args;

const userInfo = await new GithubApiService().requestUserInfo(username);
if (userInfo instanceof ServiceError) {
  console.error(`Could not fetch data for ${username}: ${userInfo.message}`);
  Deno.exit(1);
}

const card = new Card(
  [], // titles: all
  [], // ranks: all
  8, // columns
  CONSTANTS.DEFAULT_MAX_ROW,
  CONSTANTS.DEFAULT_PANEL_SIZE,
  CONSTANTS.DEFAULT_MARGIN_W,
  CONSTANTS.DEFAULT_MARGIN_H,
  CONSTANTS.DEFAULT_NO_BACKGROUND,
  CONSTANTS.DEFAULT_NO_FRAME,
);

await Deno.writeTextFile(outputPath, card.render(userInfo, COLORS.tokyonight));
