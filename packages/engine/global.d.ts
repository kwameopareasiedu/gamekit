// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type AnyObject = Record<string, Any>;

type NonEmptyString<T extends string> = "" extends T ? never : T;
