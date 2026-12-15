# Channel View for X

Read X in a Slack-style workspace. Each Home tab becomes a channel. The timeline stays where you left it when new posts arrive, and you choose when to catch up.

![Channel View with sample posts and the New posts button](docs/preview.png)

*The preview uses fictional posts. The extension shows your actual X account.*

## Install in Chrome

1. Download the [latest extension ZIP](https://github.com/nickita-khylkouski/channel-view-for-x/releases/latest/download/channel-view-for-x.zip) and extract it somewhere permanent. You can also clone this repo and use its `extension` folder directly.
2. Go to `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked**.
3. Select the folder containing `manifest.json`, then open or refresh [X Home](https://x.com/home) in a signed-in profile.

No build step is required. To update an unpacked install, replace the files in the same folder, click the extension's reload arrow, and refresh your X tabs.

## Using the feed

| To do this | Use |
| --- | --- |
| Refresh For you or Following | Click **Home** while on the timeline, the circular arrow in the header, or the selected channel. From a thread or search, Home returns to X Home. |
| Catch up without losing your place | Look for **New posts** when X signals an update. Click it when you're ready. **Messages** just scrolls to the top. |
| Keep a search | Search X in the top bar, choose a filter such as Latest, then star the result. Click the star again to remove it. |
| Jump between channels | Filter the sidebar with **Find a conversation**. On small screens, open the top-left menu first. |
| Read a thread | Click the blue reply count. Back returns to the timeline. |
| See post actions | Hover over a post or focus its buttons with the keyboard. Narrow screens keep the controls visible. |
| Change image size | Switch between **Full media** and **Compact media**. |
| Customize the workspace | Click its name to rename it. The dark palette follows X's theme. |
| Return to X | Use the exit icon in the top bar, or **Original view** on a narrow screen. Reload to restore this tab. The Chrome toolbar icon toggles the extension across tabs. |

**Posts, replies, likes, and other actions happen on X.** The bottom editor and Compose button use X's own controls. Check your audience before posting. There is no Slack connection.

## Scope and privacy

Channel View runs on `https://x.com/*`. It styles supported signed-in pages including Home, search, threads, bookmarks and lists. Messages, profiles, sign-in and settings keep X's interface. It relies on the markup and unread signals X provides, so layout changes or localization can affect the controls. It doesn't poll X for new posts.

The only extension permission is `storage`. Chrome stores your display preferences, workspace name, last tab labels and starred destinations, including any starred search terms, locally in your browser profile. These settings are shared between X accounts in that profile. No external analytics, API keys or backend are required. X still handles its own requests.

## Development

Use Node.js 22 or later. Run `npm ci` and `npm test` for the DOM tests. Run `npm run preview` to generate the offline visual fixture at `tests/fixture.html`. Its sample data exercises the layout only.

- `extension/updates.js` reads native unread cues and invokes X's existing refresh actions.
- `extension/timeline.js` handles routes, post styling, preferences and cleanup.
- `extension/workspace.js` renders the sidebar and header in a shadow root.
- `extension/timeline.css` scopes post styling to supported routes.

The bundled Lato Latin font files come from [Fontsource Lato 5.3.1](https://www.npmjs.com/package/@fontsource/lato/v/5.3.1) and include their [SIL Open Font License](extension/fonts/OFL.txt). This independent project is unaffiliated with Slack or X.
