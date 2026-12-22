# Sign-in and users

This is one area of the product spec. `docs/spec.md` has the summary and the index. Requirement codes such as D3 are unique across all areas.

## Sign-in

- **U1.** Signed out, every page shows the sign-in screen instead of the app. Every API route refuses without a signed-in session, except `GET /api/health`.
- **U2.** People sign in with their email and password, through Supabase Auth. A wrong email or password gets a message in plain words, and the email stays in the form.
- **U3.** There's no sign-up page. People are added in Supabase's dashboard. There's no sign-in with Google, no magic link and no password reset.
- **U4.** The browser holds only Supabase's publishable key and the person's session. The backend checks the session on every request and takes the person from it. No request names who is acting.
- **U5.** After signing in, the app opens the address the person asked for.
- **U6.** Signing out is in the user menu. It returns to the sign-in screen, and ends the session in this browser even without a connection. The person stays signed in on their other devices.
- **U7.** When a session has ended, the app shows the sign-in screen. If the session ends while someone is working, their next save fails with a message to sign in again, and what they typed is kept (G3).
- **U8.** Everyone can do everything. There are no roles or permissions.
- **U14.** Strangers can't create an account. When the app starts, it asks Supabase whether sign-up and anonymous sign-ins are both turned off. If either is on, or it can't tell, it refuses to start and says what to change.
- **U15.** Supabase renews a session's token about every hour. Someone working isn't interrupted, and each request uses the current token.

The sign-in screen is one white panel in the middle of the page, with the name "Accountable", an email field, a password field and a sign-in button. It uses the same surfaces and wording as the rest of the app (`docs/specs/brand.md`).

## Who added and changed

- **U9.** Each organization, contact, deal and activity records who added it, when, and who last changed it. Record pages show "Added by" and "Last changed by", each with the name and the date. An activity's timeline entry shows who logged it.
- **U10.** A person's name is their display name from Supabase. With no display name, their email address is used. Records show the name from the person's most recent request.
- **U11.** "Last changed" counts every saved change. That includes moving a deal on the board, marking a follow-up done, and a deal won by someone, which makes its main contact a customer (D4).
- **U12.** Records with no person behind them, such as the sample data, show "Sample data" as who added them, with the date, and have no "Last changed by" line.

## User menu

- **U13.** The user menu is a button showing the person's initials. The initials come from the first letter of the first and last words of the display name (one letter if it has only one word), or from the first letter of the email address when there's no name. The menu holds the theme (G9) and signing out (U6).
