# Story Glass 0.2.0

## Standalone SillyTavern extension

1. Turn off any Story Glass script in Tavern Helper / JS-Slash-Runner. For Little Hearts Club, turn off the older Little Hearts Club Dark Glass script as well.
2. Extract the `story-glass` folder into your SillyTavern installation’s `data/<user-handle>/extensions/`. For a standard single-user install the path is `data/default-user/extensions/story-glass/manifest.json`. The ZIP is for manual extraction. If the configured data root differs, use that root.
3. Refresh SillyTavern and look for **Story Glass** in Extensions. Open an RPG chat and use the gear on a panel or on the Story Glass bar above the chat.

The extension runs directly in SillyTavern. It uses no separate server plugin, Tavern Helper, or external assets.

## Tavern Helper / JS-Slash-Runner

For the Runner edition, keep the standalone extension disabled in SillyTavern’s Extensions manager. Disable the old Story Glass and Little Hearts Club Dark Glass scripts. In Tavern Helper, import the separate `Story_Glass_v0.2_JsRunner.json` as a global script, then enable the imported v0.2 entry. Refresh the page after switching editions. The two v0.2 editions share one renderer slot. If both are enabled, the standalone edition owns the panel.

Both editions use the original `storyglass.v01.` browser storage keys, v1 JSON profile format, and chat/card scope. Browser profiles, devices, and SillyTavern URLs have separate storage. Use **Профиль → Экспорт с аватарками** to move your settings. On a shared computer, use your personal browser profile for private local settings.

## Little Hearts Club

Open the specific Little Hearts Club chat. In the Story Glass gear menu, go to **Профиль**, choose **Только текущий чат**, and import the separate private `Story_Glass_Little_Hearts_Profile.json`. It contains the original 11 avatars. To share the look across that card’s chats, select **Все чаты этой карточки** instead. Keep the private JSON with your personal files.

## Infoblocks and model context

- Story Glass reads the active swipe of each assistant message and indexes the full loaded chat. Older outfits, scene events, and cumulative stats stay accessible even if their messages are outside the visible slice. A new message updates the index from the previous endpoint. Edits, swipes, and reorderings recalculate the affected history.
- The original '<infoblock>' text stays in the message. Use **Другие данные → Исходный инфоблок** to read or copy it, or open the message editor. **Вид → Скрывать исходный тег** hides raw blocks that SillyTavern exposes as tag elements. If your build escapes or strips the tags and shows their contents in the narrative, import the bundled **Display Regex** in SillyTavern’s Regex extension to hide the default infoblock on screen. Turn off that Regex to show the block inline again.
- The built-in context cleaner is off for new profiles. Leave it off to preserve the history selected by SillyTavern’s context window. Its opt-in Chat Completion mode trims only complete older blocks in outgoing assistant text. Request cleanup happens after prompt assembly and can remove information the model would otherwise see. The optional **Context Regex** is the original depth-4 fallback, including for Text Completion setups that use the Regex extension. Use at most one cleaner.
- The **Промпт** tab generates a prompt for manual use in the character note or lorebook. The original classic markers, custom tags, themes, modules, stats, and avatar controls are available in both editions.

## Sources

- [SillyTavern UI extension guide](https://docs.sillytavern.app/for-contributors/writing-extensions/)
- [SillyTavern release event definitions](https://github.com/SillyTavern/SillyTavern/blob/release/public/scripts/events.js)
- [SillyTavern release Chat Completion request hook](https://github.com/SillyTavern/SillyTavern/blob/release/public/scripts/openai.js)
