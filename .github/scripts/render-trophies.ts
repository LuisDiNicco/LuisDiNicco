// Renders the trophy card with the source of ryo-ma/github-profile-trophy,
// using the tokyonight theme, in two layouts: one single row for wide screens
// (OUTPUT) and three columns for phones (NARROW_OUTPUT).
// The source is checked out into ./trophy-src by the workflow.
import { Card } from "../../trophy-src/src/card.ts";
import { COLORS } from "../../trophy-src/src/theme.ts";
import { CONSTANTS } from "../../trophy-src/src/utils.ts";
import { GithubApiService } from "../../trophy-src/src/Services/GithubApiService.ts";
import { ServiceError } from "../../trophy-src/src/Types/index.ts";

const [username, outputPath, narrowOutputPath] = Deno.args;

const userInfo = await new GithubApiService().requestUserInfo(username);
if (userInfo instanceof ServiceError) {
  console.error(`Could not fetch data for ${username}: ${userInfo.message}`);
  Deno.exit(1);
}

const render = (columns: number) =>
  new Card(
    [], // titles: all
    [], // ranks: all
    columns, // -1 puts every trophy in one row
    10, // rows: high enough to never cut a trophy off
    CONSTANTS.DEFAULT_PANEL_SIZE,
    CONSTANTS.DEFAULT_MARGIN_W,
    CONSTANTS.DEFAULT_MARGIN_H,
    CONSTANTS.DEFAULT_NO_BACKGROUND,
    CONSTANTS.DEFAULT_NO_FRAME,
  ).render(userInfo, COLORS.tokyonight);

await Deno.writeTextFile(outputPath, render(-1));
await Deno.writeTextFile(narrowOutputPath, render(3));
