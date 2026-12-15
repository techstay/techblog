---
title: KeePassXC Password Manager
description: "Create a KeePassXC database, organize logins and generate passwords. Set up browser integration, Auto-Type, entry references and TOTP codes."
date: 2022-12-26
categories: [tools]
tags: [keepassxc, security]
cover: https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&w=1600&q=85
lightgallery: false
comment: true
---

KeePassXC is a free, open-source password manager packed with features to keep your credentials strongly encrypted. If you juggle dozens of accounts and constantly have to reset forgotten passwords, KeePassXC is well worth a try—you'll never have to memorize every password again.

## Getting Started

### Download and Install

Start by downloading and installing KeePassXC from the [official website](https://keepassxc.org).

### Create a Database

When you open KeePassXC for the first time, you'll see a welcome screen where you can create a new database. Every password you save will be stored encrypted inside this database file, so even if the file itself is exposed, your credentials stay protected.

Click **Create new database** and give your database a name.

![Create new database](https://files.seeusercontent.com/2026/12/05/5mfF/image.avif)

Next, configure the database format and encryption settings. The defaults are already well-tuned, and a 1-second decryption delay is plenty for most people. Increasing the delay raises the number of key-derivation rounds and makes brute-forcing harder, at the cost of slightly slower opens and saves.

![Encryption settings](https://files.seeusercontent.com/2026/12/05/j9sN/image.avif)

If you'd like to customize the cipher or key-derivation rounds yourself, open **Advanced Settings**. Afterward, click **Benchmark 1 sec delay** so KeePassXC can calibrate the round count to your machine's hardware.

![Advanced settings](https://files.seeusercontent.com/2026/12/05/0miZ/image.avif)

Finally, set a master password for the database. You'll need it every time you unlock KeePassXC. **If you forget this password, your database cannot be recovered—make sure you remember it!**

![Password setup](https://files.seeusercontent.com/2026/12/05/dq9P/image.avif)

If nobody else uses your computer and you'd rather not type a password every time, there is a convenience shortcut—at the cost of lower security: encrypt the database with a key file only. In the credentials dialog, click **Add additional protection**, choose **Add Key File**, and click **Generate** to create a `.keyx` key file. With key-file-only authentication, unlocking takes a single click, though anyone with access to your computer can open the vault without a password.

For stronger security, you can combine a master password *and* a key file. Keep in mind that losing either one locks you out permanently, so always keep reliable backups and never put all your eggs in one basket.

Once credentials are set, click **Done** and choose where to save the database file. Storing it inside a cloud-synced folder such as OneDrive is a great habit—every change syncs automatically, so you can recover your vault even if your local drive fails.

> [!NOTE]
> If your device supports Windows Hello, stick with a master password and enable **Quick Unlock** in settings. You can then unlock your database with your fingerprint or face—the best balance of convenience and security.
>
> ![Quick Unlock](https://files.seeusercontent.com/2026/12/05/Ao0o/image.avif)

### Create Groups

To keep things tidy, organize entries into groups by purpose. Right-click the root group, select **New Group**, give it a name, and optionally add notes and an icon.

![New group](https://files.seeusercontent.com/2026/12/05/e1Rp/image.avif)

### Save Passwords

Select a group, then open the new-entry dialog via *Entries -> New Entry* or the toolbar button.

Fill in the fields as needed:

> [!NOTE]
> You can check a window's title in its title bar or via Task Manager.

- **Title**: The entry's display name. If you plan to use Auto-Type, this should match the target application's window title.
- **Username**: The account username (existing usernames in the database will auto-complete).
- **Password**: Your password. Click the dice icon on the right to open the password generator; the colored bar underneath indicates password strength.
- **URL**: The associated website address. Click the download icon next to the field to fetch the site's favicon as the entry icon.
- **Tags**: Optional tags for filtering (ASCII/English only).
- **Expires**: Optional expiration date if you want reminders to rotate a password periodically.
- **Notes**: Any extra details you want to keep with the entry.

![Add account](https://files.seeusercontent.com/2026/12/05/v4nU/image.avif)

### Use Saved Passwords

To use a saved login, locate the entry in KeePassXC, right-click it, and choose *Copy Username* or *Copy Password*—or use the toolbar icons and default shortcuts `Ctrl+B` (username) and `Ctrl+C` (password).

![Use passwords](https://files.seeusercontent.com/2026/12/05/9ghH/image.avif)

Because other apps can inspect the clipboard, KeePassXC automatically clears copied credentials after 10 seconds by default. You can see the countdown in the bottom-right status bar.

### Auto-Type

KeePassXC's **Auto-Type** feature can type your username and password into login forms automatically.

Open settings via *Tools -> Settings* (or the gear icon), navigate to *General -> Auto-Type*, assign a global Auto-Type shortcut (such as `Ctrl+Alt+A`), and save. By default, KeePassXC asks for confirmation before typing; uncheck *Always ask before performing Auto-Type* if you want single matches to fill immediately (it will still prompt when multiple entries match).

![Auto-Type settings](https://files.seeusercontent.com/2026/12/05/1Dgl/image.avif)

You can also customize the Auto-Type keystroke sequence either per entry (in the entry editor's Auto-Type tab) or per group (right-click a group and choose *Edit Group*; editing the root group applies to everything). I use `{CLEARFIELD}{USERNAME}{TAB}{CLEARFIELD}{PASSWORD}`, which clears any pre-filled text before typing the username and password. Append `{ENTER}` if you want it to submit automatically.

![Auto-Type sequence](https://files.seeusercontent.com/2026/12/05/8omY/image.avif)

The default sequence is `{USERNAME}{TAB}{PASSWORD}{ENTER}`, which types the username, presses Tab to move to the password field, types the password, and hits Enter.

> [!NOTE]
> See the official [User Guide](https://keepassxc.org/docs/KeePassXC_UserGuide.html#_auto_type_actions) for the full list of Auto-Type placeholders.

Once configured, focus the login input field in your target app and press your Auto-Type shortcut (e.g., `Ctrl+Alt+A`)—KeePassXC will type everything in smoothly.

![KeePassXC Auto-Type](https://files.seeusercontent.com/2026/12/05/uF1y/keepassxc-autofill.avif)

> [!WARNING]
> Auto-Type does not work in every application (for example, QQ's hardened password box). It only works in apps that accept standard keyboard/clipboard input.

## Advanced Tips

### Password Generator

Open the password generator from *Tools -> Password Generator* or the dice icon in the toolbar (or right next to the password field when editing an entry).

Use it to create strong random passwords, with quick buttons to regenerate or copy to the clipboard. Switch to the advanced options to customize length and character sets.

![Password generator](https://files.seeusercontent.com/2026/12/05/i2Pl/image.avif)

> [!WARNING]
> The password generator does not keep a history—closing and reopening it generates a brand-new password. Save the password into an entry right away so you don't lose it.

### Browser Integration

Auto-Type works in browsers too (by matching the page title), provided you already created an entry. To automatically save and fill web logins directly from your browser, enable KeePassXC's browser integration.

First, install the browser extension from the [Chrome Web Store](https://chrome.google.com/webstore/detail/keepassxc-browser/oboonakemofpalcgghocfoadofidjkkk) or [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/keepassxcbrowser/pdffhmdngciaglkoonimfcmckehcpafo).

Next, open KeePassXC's settings, enable **Browser Integration**, and check the browsers you want to connect.

![Browser integration](https://files.seeusercontent.com/2026/12/05/5Qpl/image.avif)

Back in your browser, click the KeePassXC extension icon, click **Connect**, and give the connection a name. Once the icon turns green, the extension is linked and will offer to save and auto-fill logins as you browse.

![Connected](https://files.seeusercontent.com/2026/12/05/r9iG/image.avif)

### Disable Screen-Capture Protection

By default, KeePassXC blocks screenshots and screen recordings—its window shows up as a black box. If you need to turn that off temporarily (for example, while writing a tutorial), launch KeePassXC with the `--allow-screencapture` flag.

Right-click your KeePassXC desktop shortcut, open *Properties*, and append `--allow-screencapture` at the end of the *Target* field (outside the closing quote if the executable path contains spaces, preceded by a space).

![Allow screen capture](https://files.seeusercontent.com/2026/12/05/s2Lj/image.avif)

### Entry References

If the same username and password are used across multiple websites or apps, maintaining duplicate entries gets tedious. KeePassXC solves this with entry references.

Right-click the original entry, select *Clone Entry*, check *Replace username and password with references*, and confirm. Adjust the cloned entry's title or URL as needed—whenever you update the original entry, every reference updates automatically.

![Clone entry](https://files.seeusercontent.com/2026/12/05/c9Hc/image.avif)

### TOTP

KeePassXC can also store TOTP secrets for two-factor authentication.

When enabling 2FA on a website, copy the provided secret key, right-click the entry in KeePassXC, choose *TOTP -> Set up TOTP...*, paste the key into the *Secret Key* field, and click OK. KeePassXC will now generate your 6-digit verification codes directly.

![TOTP](https://files.seeusercontent.com/2026/12/05/t7pC/image.avif)

> [!WARNING]
> TOTP codes are time-based, so make sure your system clock is accurate—otherwise the generated codes won't match.

### Custom Attributes and Attachments

If an account needs extra fields beyond the basics, open the *Advanced* tab in the entry editor to add custom attributes. Check the *Protect* box next to any sensitive field to mask its value, and toggle visibility with the eye button below.

You can also attach files—such as ID scans or recovery keys—right inside the entry.

![Advanced attributes](https://files.seeusercontent.com/2026/12/05/5wGx/image.avif)

### Other Useful Settings

A few extra preferences worth enabling:

- Under *Startup*, enable *Automatically launch KeePassXC at system startup* and *Minimize window after unlocking database*.

![Auto-start](https://files.seeusercontent.com/2026/12/05/7wpV/image.avif)

- By default, clicking the close button exits KeePassXC. To keep it running in the system tray, go to *User Interface* and enable *Minimize instead of exiting the application*, *Show a system tray icon*, and *Minimize window to tray*.

![Minimize to tray](https://files.seeusercontent.com/2026/12/05/Qlv1/image.avif)

- If your system supports Windows Hello or Touch ID, enable **Quick Unlock** for biometric unlocking.

![Quick Unlock](https://files.seeusercontent.com/2026/12/05/Ao0o/image.avif)

### Auto-Start with Administrator Privileges

Because KeePassXC normally launches with standard user privileges, it cannot Auto-Type into elevated (administrator) windows. Its built-in auto-start option only launches as a standard user, so to auto-start it elevated on Windows, use Task Scheduler.

First, turn off KeePassXC's built-in auto-start. Then open an elevated Command Prompt or PowerShell window and create a scheduled task—replace `KeePassXC.exe` with the full path to your executable (wrapped in quotes if it contains spaces):

```sh
schtasks /create /tn KeePassXC /tr "KeePassXC.exe" /sc ONLOGON /rl HIGHEST
```

Test the task right away:

```sh
schtasks /run /tn KeePassXC
```

If KeePassXC opens, you're all set—it will launch elevated on every login. If nothing happens, double-check the path, delete the task, and recreate it:

```sh
schtasks /delete /tn KeePassXC
```

## Conclusion

That covers the essentials and handy power-user features of KeePassXC. Hopefully it makes managing your passwords much simpler and safer. See you in the next guide!
