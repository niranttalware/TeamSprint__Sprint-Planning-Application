# Team Sprint

A manager plans sprints and assigns tasks. Developers record progress and hours. The dashboard compares the plan with what happened.

## Run it

You need Node.js 22.12 or newer and MongoDB running on this computer.

```
npm run setup     (first time only)
npm start
```

Open http://localhost:4300. Press `Ctrl+C` in the terminal to stop.

The first visit asks you to create the admin account. The admin adds managers, and each manager adds their own developers.

To look around with example data first, run `npm run sample-data` before creating an account. It prints the logins to use, and only works while the app is empty.

## How it is used

1. **Team:** the admin adds each manager, and the manager adds each developer with a temporary password and passes it on.
2. **Sprints:** the manager creates a sprint, opens it, and adds tasks with a developer, a start date and planned hours.
3. **My tasks:** the developer logs in, chooses their own password, and starts, updates and finishes their tasks.
4. **Dashboard:** the manager sees progress, overdue tasks, and planned against actual hours.

## Rules the app applies

- Six planned hours make one working day. Weekends are skipped; public holidays are not.
- A task needs actual hours before it can be marked done.
- The finish date is set automatically. A manager can correct it by editing the task.
- Planned and actual hours are compared on finished tasks only.
- Each manager has a separate team and cannot see another manager's developers, sprints or results. The admin sees every team, and can run one too.
- A developer can move to another manager once they have no open tasks. **Hand over** moves a manager's whole team, sprints included.
- Developers can see and change only their own tasks. The backend enforces this.
- Deleting a sprint deletes its tasks. People are switched off rather than deleted, so their results stay.

## Where things are

| Folder | What it holds |
|---|---|
| `backend/src/routes` | What the API can do: login, team, sprints, tasks, reports |
| `backend/src/models` | What is stored in MongoDB |
| `backend/src/lib/dates.js` | The working-day rule (also in `frontend/src/app/core/dates.ts` for the form preview) |
| `backend/test` | Automatic tests. Run with `npm test`; they use temporary databases |
| `frontend/src/app/pages` | One file, or pair of files, per screen |
| `frontend/src/styles.css` | All colours and styling |

Settings are in `backend/.env`. Keep that file private, since it holds the login secret.

## Putting it online

Run `npm run build`, then `npm run start:prod`. The backend then serves the website too, on port 4000. Use HTTPS and a MongoDB that needs a password, and create the admin account straight away, because the first visitor is offered it.
