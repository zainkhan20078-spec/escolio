# Escolio user manual

Escolio is a study notebook that sits in Chrome's side panel. This manual is for students using it. To change or build the code, see the [development notes](DEVELOPMENT.md).

## Contents

- [Install](#install)
- [The side panel at a glance](#the-side-panel-at-a-glance)
- [Write notes and equations](#write-notes-and-equations)
- [Use templates](#use-templates)
- [Preview and copy](#preview-and-copy)
- [Notebooks and subjects](#notebooks-and-subjects)
- [Ask or search](#ask-or-search)
- [Add your AI key](#add-your-ai-key)
- [Import files](#import-files)
- [Connect Google Docs](#connect-google-docs)
- [Back up and restore](#back-up-and-restore)
- [Browser agent](#browser-agent)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Fix common problems](#fix-common-problems)
- [Privacy in short](#privacy-in-short)

## Install

This puts Escolio into Chrome. It is not on the Chrome Web Store, so you build it once on your computer and load it yourself.

You need Google Chrome 120 or newer, [Node.js](https://nodejs.org) 22.13 or newer and Git.

1. Open a terminal and go to a folder with a short path. On Windows, `C:\code` works well.
2. Run these commands:

   ```bash
   git clone https://github.com/zainkhan20078-spec/escolio.git
   cd escolio
   npm install
   npm run build
   ```

3. In Chrome, open `chrome://extensions`.
4. Turn on **Developer mode**.
5. Choose **Load unpacked** and select the `dist` folder inside `escolio`.
6. Click the Escolio button in Chrome's toolbar. If you cannot see it, look under the puzzle-piece button.

Keep the `escolio` folder where it is. Chrome runs the extension from it.

## The side panel at a glance

This shows where everything is.

![The side panel on a Math page, with eight numbered parts](media/manual/at-a-glance.png)

1. The notebook and subject you are in. Press it to open the list of notebooks.
2. **AI key and backup** menu.
3. The four views: **Notes**, **Search**, **Progress** and **Help**.
4. **Undo**, **Redo**, **Templates**, **Preview** and **More actions**, in that order.
5. Buttons that insert a fraction, power, root and other structures. The row scrolls sideways.
6. The page. Note lines and equations share it.
7. An equation. Black parts are printed and blue parts are yours to change.
8. A reminder of the equation keys.

In a wide window, the views and notebooks sit in a bar on the left. To get the wide layout in a full tab, right-click the Escolio toolbar button and choose **Options**.

**Progress** counts the words in every subject and shows the state of Google Docs sync. Press a subject there to open it. **Help** lists shortcuts.

## Write notes and equations

This lets you keep sentences and typeset maths on the same page. Your notes are saved on your computer as you type.

![A Physics page with two note lines and two equations](media/manual/write.png)

### Add an equation

1. Type a note line on a **Math** or **Physics** page.
2. Press **Ctrl+M** to add an equation below it, or press a structure button.
3. Fill in the fields. Some start with a value: select it and type over it.
4. Press **Enter** to move to the next field. After the last field, **Enter** starts a new note line.

Press the empty part of the page to carry on writing.

In an empty equation you can also type a command and press **Space**: `\frac`, `\der`, `\vec`, `\lim`, `\pow`, `\sub`, `\sqrt` or `\paren`. Physics pages also accept `\int`.

For a matrix, type `[a b; c d]` in a plain equation field. For a determinant, type `|a b; c d|`.

**Copy equation** and **Delete equation** sit beside each equation.

### Physics units and symbols

The row of buttons on a Physics page scrolls sideways to show units and symbols. In a note line, `\ohm`, `\mps`, `\int` and `\si` followed by **Space** write Ω, m/s, ∫ and a space for an SI unit.

### Lengua and your own subjects

These are plain writing pages. **Lengua** checks spelling in Spanish and has buttons for á, é, ñ, ¿ and ¡. You can also type `\a`, `\e`, `\i`, `\o`, `\u`, `\n`, `\dia` (ü), `\abrirpreg` (¿) or `\abrirexcl` (¡), then **Space**.

## Use templates

Templates give you a common formula ready to fill in.

![The Math templates sheet filtered to calculus](media/manual/templates.png)

1. Choose **Templates**.
2. Type in **Find a formula**. You can search by name or topic.
3. Press a formula. It goes after the line you were on.
4. Type your own values over the letters or starting values.

Maths templates cover algebra, functions, calculus, trigonometry, analytic geometry and probability. Physics templates cover mechanics, fields, electromagnetism, circuits, waves and optics, and modern physics. Syllabuses differ between autonomous communities, so check formulas and notation against your own.

## Preview and copy

Preview shows the finished page without editing controls.

![The Math page in Preview](media/manual/preview.png)

Choose **Preview** (the eye). Choose **Edit** (the pencil) to go back.

To copy a whole page as plain text, open **More actions** and choose **Copy all**. Equations are written out in plain characters, so an integral looks like `integral_{0}^{2}`.

## Notebooks and subjects

Notebooks keep courses or terms apart. A new notebook has **Math**, **Physics**, **Lengua** and **AI Assistant**.

![The list of notebooks with an added History subject](media/manual/notebooks.png)

| To | Do this |
| --- | --- |
| Make a notebook | Press **New notebook** (the + beside **Notebooks**). |
| Rename a notebook or hide subjects | Open its menu and choose **Notebook settings**, then **Save changes**. |
| Reorder notebooks | Choose **Move up** or **Move down** in its menu. |
| Add your own subject | Press **Add subject**. |
| Rename or archive a subject | Open the menu beside it. |
| Get an archived subject back | Open **Archived** under the notebook and press **Restore**. |
| Delete an archived subject for good | On a page of that notebook, open **More actions**, then **Archived subjects**, and press the bin. |
| Delete a notebook | Choose **Delete notebook** in its menu. |

Archiving keeps the notes. Deleting a notebook or an archived subject cannot be undone.

## Ask or search

This finds words in your notes and, if you want, asks an AI service about them.

![Search results, with the source buttons under the question box](media/manual/search.png)

Open **Search** and type. Matches appear under **In your notes**. Nothing is sent anywhere while you type. Accents count, so search for `poesía`, not `poesia`.

The buttons under the box add more. In the side panel they show only icons, in this order:

| Button | What it does |
| --- | --- |
| **Add files** | Reads files and adds their text to your question. |
| **Search Google Drive** | Finds matching Drive files. Google asks for access first. |
| **Search the web in a new tab** | Opens Google results for your words. |
| **Read this page** | Adds the text of the page in your current tab. |
| **Read the screen** | Takes a picture of the visible tab and reads the text in it. |

To ask a question:

1. [Add your AI key](#add-your-ai-key).
2. Type the question and add any sources.
3. Press **Ask** followed by your provider's name, for example **Ask Gemini**.

Matching parts of your notes go with the question. Long files or pages are cut: only about the first 12,000 characters of each are sent. An answer in **Search** is not saved, so press **Copy** if you want to keep it. AI answers can be wrong, so check them.

### The AI Assistant subject

**AI Assistant** answers with your notebook's Math, Physics and Lengua pages as context. Type under **Ask about these notes** and press **Ask**.

Each answer is added to **Saved notes** on the same screen, together with text you import. You can edit or delete anything there. Saved notes are searched by **Search**, but they are not sent with questions you ask here.

## Add your AI key

A key lets Escolio send your questions to an AI service in your name. Escolio has no AI of its own, and the service may limit or charge your account under its terms.

![The AI key menu with an empty key field](media/manual/ai-key.png)

1. Create a key on the website of Gemini, Groq or OpenRouter. Check its age rules; you may need an adult to do this.
2. In the side panel, open **AI key and backup** (top right). In a wide window, press **AI key** at the bottom of the left bar.
3. Choose the **Provider**.
4. Paste the key and press **Save key**.

The key is encrypted before it is stored, but the means to unlock it is in the same Chrome profile. Anyone who can use your profile could use it. Never share your key.

To remove a key, open **AI Assistant**, then **Provider and API key**, and press **Remove newest key**.

To use another service that accepts the OpenAI chat format:

1. In **AI Assistant**, open **Add another provider**.
2. Fill in **Provider name**, **API base URL** (usually ending in `/v1`) and **Model names, separated by commas**.
3. Press **Add provider**, then save its key.

Escolio uses the first model name. If a built-in model stops working, you can add the provider again under a different name with a newer model.

## Import files

Importing adds the text of your study files to a notebook.

![The Import study material sheet](media/manual/import.png)

1. Open a page in the notebook.
2. Open **More actions** and choose **Import study material**.
3. Drop the files on the box, or press it to choose them.

The text goes into **Saved notes** in the notebook's **AI Assistant** subject, where you can read and edit it.

You can add PDF, DOCX, TXT, MD, PNG, JPG and ZIP files. Files are read on your computer. Pictures are read by text recognition in Spanish and English, which also works offline. It often misreads handwriting and formulas. A scanned PDF gives no text, so add its pages as pictures.

| Limit | Maximum |
| --- | --- |
| Files at once | 50, and 100 MB together |
| One file | 50 MB |
| Inside a ZIP | 500 files, 25 MB each, 100 MB in total |

**Read the screen** (**Alt+S**) also puts text into **Saved notes**. The **Read the screen** button in **Search** only adds it to your next question.

## Connect Google Docs

This copies each notebook into a Google Doc, so you can read it elsewhere.

It only works if whoever built your copy of Escolio set up [Google sign-in](DEVELOPMENT.md#google-oauth). Without it, everything else still works and notes stay on your computer.

1. In the side panel, open the list of notebooks. In a wide window, look at the bottom of the left bar.
2. Press **Connect Google Docs**.
3. Read Google's request and accept it if you agree. It includes permission to read all your Drive files.

After you edit a notebook, Escolio writes it to a Doc with the same name, in a Drive folder called "Bachillerato Notes" followed by the year. Every subject with notes is included, also archived ones.

**Do not write in that Doc.** Each sync replaces everything in it with your notebook. If you delete all your notes, the Doc is emptied too. Deleting a notebook leaves its Doc in Drive.

If you are offline, changes wait on your computer and are retried. If a sync fails, press **Reconnect Google Docs**.

### Ask and write to Docs

In **AI Assistant**, open **Google Docs commands**, type your request in the question box and press **Ask and write to Docs**. For example:

- "Explain entropy and add this to the Thermodynamics section"
- "Summarise waves and put this in a new doc called 'Waves'"

Without a document name it writes to one called "Current Notebook". The words "overwrite" or "from scratch" replace the whole Doc. **Show headings** lists a Doc's headings. These commands need a key for Gemini, Groq or OpenRouter.

### Practice tools

**More actions**, then **Practice tools**, puts deliberate spelling mistakes into the notebook's Google Doc so you can practise spotting them. **Add practice mistakes** keeps a clean copy on your computer. **Restore clean notes** writes it back. The next sync also replaces the mistakes.

## Back up and restore

A backup is a file you can use to get your notebooks back.

![The Export a backup confirmation](media/manual/backup.png)

To save a backup:

1. Open **AI key and backup** (in a wide window, **Backup**).
2. Press **Export backup**, then **Export backup** again to confirm.
3. Keep the downloaded file somewhere private.

To restore it:

1. Open the same menu and press **Import backup**.
2. Choose the file.
3. Read the warning and press **Import backup**.

Restoring **replaces everything** you have now. Changes still waiting to sync are dropped; edit a notebook afterwards to sync it again. On another computer or Chrome profile, enter your AI keys again.

Back up before you remove the extension, because removing it deletes its notes.

## Browser agent

The agent tries to carry out a goal on the web page in your current tab by clicking, typing and scrolling.

![The Browser agent settings](media/manual/browser-agent.png)

1. Open the web page, then **AI Assistant**, then **Browser agent**.
2. Choose a **Mode**.
3. Write your **Goal** and press **Run agent**.

In **Watch mode** it outlines the target and asks before each action. In **Auto mode** it asks only when a label looks destructive, such as "delete" or "buy". That check can miss things, so do not use Auto mode where a wrong click matters.

It stops after at most eight steps and can get things wrong. Page labels and your goal are sent to your AI provider. It needs a key for Gemini, Groq or OpenRouter.

Escolio also watches every page for CAPTCHA boxes ("I am not a robot"), even when the agent is off. When it sees one, it outlines it, brings that tab to the front and sends a notification. You solve it yourself.

## Keyboard shortcuts

These work while the Escolio panel has the keyboard, so click in it first.

| Keys | Action |
| --- | --- |
| Ctrl+Shift+H | Open Help |
| Alt+N | New notebook |
| Ctrl+Shift+E | Export backup |
| Ctrl+Shift+I | Import backup |
| Ctrl+, | Notebook settings |
| Alt+S | Read the screen |

In equations:

| Keys | Action |
| --- | --- |
| Ctrl+M | From a note line, add an equation below |
| Tab, Shift+Tab | Next or previous field |
| Arrow keys | Move to a neighbouring field |
| Enter | Next field; after the last one, a new note line |
| Shift+Enter | New note line under the equation |
| Ctrl+Z | Undo |
| Ctrl+Shift+Z or Ctrl+Y | Redo |

## Fix common problems

| What you see | Why | What to do |
| --- | --- | --- |
| "Manifest file is missing or unreadable" when loading | You chose the wrong folder. | Choose the `dist` folder, after `npm run build`. |
| Odd fonts, or Chrome cannot load some files (Windows) | The folder path is too long. | Move `escolio` to a short path, build and load it again. |
| "Gemini has no API key that can be used right now…" | No key is saved, or it is resting after a rate limit. | Add a key, or wait two minutes. |
| "No available API key for provider Gemini." (or Groq, OpenRouter) | No built-in service has a key, or the key is resting after a rate limit. | Add a key for Gemini, Groq or OpenRouter, or wait two minutes. |
| "AI request failed: RATE_LIMIT_429" | The service says you have asked too often. | Wait, or check your limit on its website. |
| "Gemini call failed:" or "Model call failed:" and more text | The service refused the request, often because of a wrong key or retired model. | Read the text, then check the key and model. |
| "Could not read this page: Could not establish connection. Receiving end does not exist." | Escolio cannot reach the page. It may be a Chrome page, or a tab opened before you installed. | Reload the tab. Chrome's own pages cannot be read. |
| "Imported 1 file." but no text in **Saved notes** | The PDF is made of scanned pictures. | Add the pages as PNG or JPG. |
| "Imported with warnings: Unsupported file format…" | Escolio cannot read that type. | Save it as one of the listed types. |
| "RAR files cannot be opened here…" | RAR is not supported. | Extract it, or make a ZIP. |
| "… exceeds the 50 MB file-size limit." | The file is too big. | Split it into smaller files. |
| **Progress** shows "Last error: The user is not signed in." | Google is not connected. | Ignore it if you do not use Google Docs. Otherwise press **Connect Google Docs**. |
| "Could not connect Google Docs:" and more text | Google sign-in failed or is not set up for your copy. | Ask whoever built it to check [Google sign-in](DEVELOPMENT.md#google-oauth). |
| A tab jumps to the front with "CAPTCHA needs your attention" | A page shows a CAPTCHA box. | Solve it yourself, or close the page. |

## Privacy in short

There is no Escolio server, account or tracking. Notes are stored in your Chrome profile.

Things leave your computer only when:

- You ask an AI. Your question goes to your provider with the notes, files, Drive results or page text used as context.
- You run the browser agent. Your goal and the page's labels go to your provider.
- You search Google Drive or the web.
- You connect Google Docs. Edited notebooks are then copied to Google.

Escolio runs a script on every page you open, to spot CAPTCHA boxes and to read or act on a page when you ask. See the [privacy notice](../PRIVACY.md) for more.
