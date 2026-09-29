// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

type AnyObject = Record<string, Any>;

type Writeable<T> = { -readonly [P in keyof T]: T[P] };
