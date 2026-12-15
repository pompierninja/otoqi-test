/** A select's plain string value read back as the option it names, or undefined. */
export function findOption<Option extends string>(
  options: readonly Option[],
  value: string | undefined,
): Option | undefined {
  return options.find((option) => option === value);
}
