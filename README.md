# GoalPath

You are an expert full-stack web app generator.
Build a **responsive productivity web app** with an **iOS / macOS themed UI**.

### 1. Overall Goal

Create a **personal productivity dashboard** centered around a **calendar-based task system**, with streaks, badges, and a macOS-style desktop layout.
The site must work beautifully on **mobile, tablet, and desktop**.

No account system with email/password.
User just enters a **name**; in the backend, maintain an **anonymous userId** to store their data.

---

### 2. Tech & Architecture

* Use **modern HTML, CSS, JavaScript** (React preferred if supported; otherwise clean modular JS).
* Use **responsive design** (CSS Flexbox/Grid, media queries).
* Implement a **light mode and dark mode toggle**, and default to OS preference if possible.
* Persist user data using:

  * A simple **backend API** with a database (or mock backend if full backend is not possible) keyed by a generated **userId**, and
  * Additionally use **localStorage** in the browser to keep user logged in by name + userId.

---

### 3. Main Layout (Mac Desktop Style Dashboard)

**Dashboard should look like a macOS desktop:**

* Background like a **macOS wallpaper** (abstract/gradient style, no copyrighted material).
* At the **bottom**, create a **macOS-style dock**:

  * Centered dock with rounded rectangle background and blur/glassmorphism effect.
  * Dock icons for:

    * Calendar
    * Tasks
    * Focus Mode
    * Notes
    * Stats / Analytics
    * Settings (for theme, preferences)
* Clicking each dock icon switches views in the main area using smooth animations (like switching windows on macOS).

**Top area:**

* A top bar similar to macOS menu bar:

  * Show current date & time.
  * Show user name (e.g., “Hi, [Name]!”).
  * A simple “Today’s focus” text (editable).
  * Light/Dark mode toggle icon (sun/moon).

---

### 4. Calendar & Task Features (Core Requirement)

Create a **full month calendar** view as the primary Productivity view.

**Calendar behavior:**

* Each day is a clickable **day cell**.
* When user **clicks a day cell**:

  * Open a **small popup modal** over/near that cell with:

    * List of tasks for that day.
    * A simple form to **add a new task**:

      * Title (required)
      * Optional description
      * Optional tag / category
      * Optional priority (Low/Medium/High)
      * Optional color selection (or auto-assign color).

**Tasks in day cells:**

* For each task added on a specific date:

  * Show a small **colored indicator / pill / chip** inside the day cell.
  * Each different task should have **distinct color** or colored label, so multiple tasks are easily distinguishable.
* If there are **multiple tasks**:

  * Show up to 2–3 task labels or colored dots, plus “+X more”.
  * Clicking the day cell opens a popup with **full list of tasks** for that day.

**Task completion behavior:**

* When a task is marked as **completed**:

  * In the popup and in any list views, display the task **with strikethrough text**.
  * Optionally, dim the color slightly or show a checkmark icon.
* Ability to:

  * Edit a task.
  * Delete a task (show a confirmation popup with iOS-style design).

---

### 5. iOS / macOS Themed UI

The entire UI should look like **native Apple design language**:

* Use **rounded corners, blur/glass panels**, and subtle shadows.
* Use **iOS-style modals**:

  * For add task popup
  * For confirmation dialogs (delete task, clear day, etc.)
  * For celebration/badge popup
* Buttons, toggles, and switches should look like **iOS controls**.
* Typography similar to San Francisco style (use a system font stack that approximates iOS/macOS).
* Use **animations** that are smooth and subtle (fade, slide, scale).

---

### 6. Dark Mode / Light Mode

* Global **theme toggle**:

  * Light mode: soft light background, subtle gray panels.
  * Dark mode: dark background with slightly lighter panels and glowing dock.
* Persist the selected theme per user in localStorage/backend.
* All components — calendar, popups, dock, top bar — must support both modes.

---

### 7. Streaks, Badges, and Celebrations

**Daily & Monthly streak logic:**

* Track **daily task completion streak** per user:

  * A day counts as “completed” if the user completes at least one task.
* Show a **streak counter** somewhere visible (e.g., in top bar or Stats view).
* Show:

  * Current streak (in days)
  * Best (longest) streak

**Monthly streak & badges:**

* If the user completes tasks on **every day of a month**:

  * Award a **badge** (e.g., “Monthly Productivity Champion”).
  * Show an **iOS-style celebration popup**:

    * Confetti animation
    * Large badge icon
    * Short congratulatory message
* Store earned badges in a **Badges / Achievements section** in the Stats/Analytics view.

---

### 8. Extra Cool Productivity Features (Do NOT disturb the core calendar/todo features)

Add the following **extra features** in separate sections so they don’t interfere with the main calendar flow:

1. **Focus Mode (Pomodoro-style)**

   * In the “Focus” view:

     * A simple timer (25 min default, but configurable).
     * User can select a task from today’s task list to “focus” on.
     * When timer ends, show a subtle notification or popup.
     * Option to log how many focus sessions completed per day.

2. **Quick Notes Widget**

   * A small notes panel:

     * Simple text notes (no complex formatting).
     * Pin important notes.
     * Notes are per user and saved automatically.

3. **Daily Goals Panel**

   * Allow user to define **3 main goals for today**.
   * Display them prominently on the dashboard.
   * Once done, show them with strikethrough and a small celebratory micro-animation.

4. **Stats / Analytics View**

   * Simple and clean analytics (no heavy graphs needed, but you can use simple charts if possible):

     * Number of tasks completed per day/week/month.
     * Streak history.
     * Focus sessions completed per week.
   * Present data using minimal iOS-style cards.

5. **Keyboard Shortcuts (Optional but Nice)**

   * For desktop:

     * `N` to add a new task for today.
     * `F` to open Focus mode.
     * `D` to toggle dark/light mode.

6. **Data Export / Import (Optional)**

   * Allow user to **export tasks + notes + streak stats** as JSON.
   * Option to import JSON back to restore data.

---

### 9. Popups and Modals (iOS Look)

Implement the following modals with iOS look and feel:

* **Add Task Popup**

  * Opens when clicking a day cell or “+” button.
  * Contains form elements styled like iOS sheets.

* **Task Details Popup**

  * When clicking a specific task (e.g., from popup list), show details:

    * Title
    * Description
    * Date
    * Status
    * Priority
    * Buttons: Edit, Delete, Mark Complete.

* **Confirmation Popup**

  * For delete or destructive actions:

    * “Are you sure?”
    * Buttons: Cancel (gray), Delete (red).

* **Celebration Popup**

  * For monthly streak badge:

    * Badge image/icon
    * Confetti animation
    * Text like “You completed a full month!”.

---

### 10. User Handling (No Traditional Account Signup)

* On first visit:

  * Show a **simple welcome screen** that asks:
    “What should I call you?” with a single **Name** input.
  * Once user submits:

    * Generate an anonymous **userId** (UUID).
    * Store { name, userId } in **localStorage** and backend.
* On subsequent visits:

  * Automatically log in using stored userId and show dashboard.

---

### 11. Quality & UX

* The entire experience should feel **smooth, minimal, and Apple-like**.
* Use gentle animations (not too flashy) to keep focus on productivity.
* Ensure:

  * Fast loading.
  * Responsive layout on mobile, tablet, and desktop.
  * Clear visual hierarchy and spacing.
* Make sure **calendar + task features** remain the main focus.
  All extra features (Focus, Notes, Stats) must stay complementary and not clutter the main view.

---

Generate all necessary frontend and backend code, styles, and assets to run this web app.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://zunogoal.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/27fabdeb-2c6e-4648-9faa-449bcf1bdb9e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
