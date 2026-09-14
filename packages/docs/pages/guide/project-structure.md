# Project Structure

In this guide, we'll examine a GameKit project directory and outline the function of every
file/folder.

## Create a Project

Run the following command to create a new GameKit project at the provided path:

```bash
gamekit init <project-folder> # Create a new folder for the project
# or 
gamekit init . # Create the project files in the current directory
```

You'll be prompted for the project name, description, version, author and package manager.

![](../assets/gamekit-init-dialog.png)

> `gamekit init` will fail if the target directory is not empty.

Next, you need to install the project dependencies. The exact command will depend on the package
manager you chose in the prompt above:

```bash fct_label="Yarn"
yarn install
# or
yarn
```

```bash fct_label="NPM"
npm install
```

## Project Content

A typical GameKit project has the directory structure shown in the image below. The table below
describes the function of each file/folder.

![](../assets/gamekit-project-structure.png)

| Path                | Description                                                                                                           |
|---------------------|-----------------------------------------------------------------------------------------------------------------------|
| `gamekit/`          | Auto-generated folder GameKit uses as a workspace. It's completely managed by the engine                              |
| `src/`              | Contains all source code and assets for your game                                                                     |
| `src/assets/`       | Contains all asset files needed for your game                                                                         |
| `src/public/`       | Contains files to include in the final public directory as-is                                                         |
| `src/index.html`    | This is the index HTML file which points to your game. You can use it to add custom metadata to the `<head>` tag      |
| `src/main.ts`       | This is the entry point into your game. Here is where you initialize GameKit and set things in motion                 |
| `src/main.css`      | This is the main CSS file of your game. You can use it to customize UI elements.                                      |
| `.env`              | Contains environment variables your game might need at runtime                                                        |
| `.gitignore`        | [Git](https://git-scm.com/){:target=_blank} ignore file, indicating files that should be ignored from version control |
| `.prettier`         | Configuration file for the [Prettier](http://prettier.io/){:target=_blank} code formatter                             |
| `eslint.config.js`  | Configuration file for the [ESlint](https://eslint.org/){:target=_blank} code linter                                  |
| `gamekit.config.ts` | Configuration file for GameKit                                                                                        |
| `package.json`      | Configuration file for Node/NPM                                                                                       |
| `tsconfig.json`     | Configuration file for the Typescript compiler                                                                        |

## Next Steps

In the next tutorial, we'll go over core GameKit concepts you need to understand to use the engine,
beginning with the engine [architecture](core-concepts/architecture.md).

