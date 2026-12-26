# Adding controller input to a browser game

Use pad.mjs directly. Read README.md and preserve keyboard, touch and existing native controller input. Map actions to the game's own input system. Use taps for one-shot actions and held state for movement. Clear input on null and call the disposer on teardown. Provide short controls labels. Return true only for actions actually handled. Use announce: false to opt out of embedded capability messages.

Keep the module offline. Do not add analytics, accounts, secrets or host-specific backend dependencies. Run node --test and test the examples page. Distinguish simulated results from hardware results when sharing compatibility.
