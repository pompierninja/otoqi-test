// A select's value is a plain string: this reads it back as the option it names, if any.
export function findOption<Option extends string>(
  options: readonly Option[],
  value: string,
): Option | undefined {
  return options.find((option) => option === value);
}
