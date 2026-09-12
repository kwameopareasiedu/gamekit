# Getting Started

This guide will take you from installing GameKit to setting up a basic project.

## Requirements

Making games with GameKit requires knowledge in the following:

- TypeScript/JavaScript
- The [Node.js](https://nodejs.org/){:target=_blank} JavaScript runtime
- Node Package Managers (**NPM**, **Yarn**, **PNPM**)

GameKit requires the following installed on your computer:

- [Node.js](https://nodejs.org/en/download){:target=_blank} (22 or higher)
- Node Package Manager (**NPM**) or **Yarn**.

> _NPM is automatically installed when you install Node.js_

## Installation

Install the GameKit CLI globally using the command:

```bash fct_label="Yarn"
yarn global add gamekit-cli@latest
```

```bash fct_label="NPM"
npm i -g gamekit-cli@latest
```

Next, run the `gamekit` command in your terminal to show the help dialog.

```
gamekit
```

![](../assets/gamekit-help.png)

## Your First Game

With GameKit installed, you are ready to begin creating games.

### Create Project

Run the following command to initialize a new GameKit project into a new directory.

```bash
gamekit init <project-folder>
```

You'll be prompted for the project name, description, version, author and package manager.

![](../assets/gamekit-init-dialog.png)

> `gamekit init` will fail if the target directory is not empty.

### Install Dependencies

After creating your project folder, you need to install the project dependencies.

Open a terminal in the root of your project folder and run this command to install the dependencies:

```bash fct_label="Yarn"
yarn install
```

```bash fct_label="NPM"
npm install
```

### Start The Dev Server

You can now begin development by starting the dev server. This is a
[Vite](https://vite.dev){:target=_blank} server which automatically updates your game in the
browser when you make changes to your source files, giving you instant updates.

In a terminal at the root of your project folder, run this command to start the dev server:

```bash fct_label="Yarn"
yarn dev
```

```bash fct_label="NPM"
npm run dev
```

Your dev server is not live at the provided URL, which you can open in your browser (in this
example, `https://localhost:5173`).

![](../assets/gamekit-dev-cmd-log.png)

### Test The Project

Your project comes with a default scene configured for you.

To test this, open your browser's console and press the **space bar**.

You should see the key events being logged there if the project is set up correctly.

## Next Steps

Congratulations! You just created you first GameKit game project. Exciting, huh?

In the next tutorial, [Project Structure](./project-structure.md), we'll explore a GameKit the
project directory and see what each file/folder is responsible for.

<config contentWidth="center"/>
