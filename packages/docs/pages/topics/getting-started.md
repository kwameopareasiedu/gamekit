# Getting Started

Run the following command to create a new GameKit project at the provided path:

```bash fct_label="In a specific directory"
gamekit init <path-to-project-directory>
```

```bash fct_label="In the current currectory"
gamekit init .
```

You'll be prompted for the project name, description, version, author and package manager.

![](../assets/images/gamekit-init-dialog.png)

## Install Dependencies

Next, install the project dependencies. The command varies based on your package manager:

```bash fct_label="Yarn"
yarn install
```

```bash fct_label="NPM"
npm install
```

## Run The Dev Server

Start the dev server using the following command. The dev server watches your source files and
restarts when changes are detected to provide a rapid development experience.

```bash fct_label="Yarn"
yarn dev
```

```bash fct_label="NPM"
npm run dev
```

![](../assets/images/gamekit-dev-cmd-log.png)

## Project Content

A typical GameKit project has the directory structure shown in the image below. The table below
describes the function of each file/folder.

![](../assets/images/gamekit-project-structure.png)

| Path                | Description                                                                                                           |
|---------------------|-----------------------------------------------------------------------------------------------------------------------|
| `gamekit/`          | Auto-generated directory GameKit uses as a workspace                                                                  |
| `src/`              | Contains all source code and assets for your game                                                                     |
| `src/assets/`       | Contains all asset files needed for your game                                                                         |
| `src/public/`       | Contains files to include in the final public directory as-is                                                         |
| `src/main.tsx`      | The entry point into your game                                                                                        |
| `src/main.css`      | The main CSS file of your game. You can use it to customize UI elements.                                              |
| `.env`              | Holds environment variables your game might need at runtime                                                           |
| `.gitignore`        | [Git](https://git-scm.com/){:target=_blank} ignore file, indicating files that should be ignored from version control |
| `.prettier`         | Configuration file for the [Prettier](http://prettier.io/){:target=_blank} code formatter                             |
| `eslint.config.js`  | Configuration file for the [ESlint](https://eslint.org/){:target=_blank} code linter                                  |
| `gamekit.config.ts` | Configuration file for GameKit                                                                                        |
| `package.json`      | Configuration file for Node/NPM                                                                                       |
| `tsconfig.json`     | Configuration file for the Typescript compiler                                                                        |

## Next Steps

In the next guide, we'll look at [core concepts](core-concepts.md) to understand about the engine.

