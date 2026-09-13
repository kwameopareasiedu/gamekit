# Project Structure

When you run `gamekit init <project-folder>`, GameKit creates and populates a new project directory.

In this tutorial, we'll go over the project directory structure and explain what each file/folder
does.

![](../assets/gamekit-project-structure.png)

| Path                    | Description                                                                                                                   |
|-------------------------|-------------------------------------------------------------------------------------------------------------------------------|
| `gamekit/`              | Auto-generated/managed folder GameKit uses as a workspace                                                                     |
| `src/`                  | Contains all your game's source code and assets                                                                               |
| `src/assets/`           | Contains all your game's asset files                                                                                          |
| `src/public/`           | Contains files copied over to the final public directory as-is                                                                |
| `src/public/index.html` | This is the index HTML file which points to your game. You can use it to add custom metadata to the `<head>` tag              |
| `src/public/main.ts`    | This is the entry point into your game. Here is where you initialize GameKit and set things in motion                         |
| `src/public/main.css`   | This is the main CSS file of your game. You can use it to customize UI elements.                                              |
| `.env`                  | Contains environment variables your game might need at runtime                                                                |
| `.gitignore`            | Ignore file for [Git](https://git-scm.com/){:target=_blank}, indicating files that should not be checked into version control |
| `.prettier`             | Configuration file for the [Prettier](http://prettier.io/){:target=_blank} code formatter                                     |
| `eslint.config.js`      | Configuration file for the [ESlint](https://eslint.org/){:target=_blank} code linter                                          |
| `gamekit.config.ts`     | Configuration file for the GameKit game engine                                                                                |
| `package.json`          | Configuration file for Node/NPM                                                                                               |
| `tsconfig.json`         | Configuration file for the Typescript compiler                                                                                |

## Next Steps

In the next tutorial, we'll go over GameKit's core [architecture](./architecture.md) and how you
will think about your game world/scenes in order to realize them with the engine.

<config hideTOC contentWidth="wide"/>
