export function buildRecoveryMailto(options: {
  to: string;
  deviceId: string;
  recipeId: string;
  title: string;
}): string {
  const subject = 'Popote : récupération de mes recettes';
  const body = [
    "Bonjour, j'ai changé de téléphone et oublié mon code.",
    '',
    `new_device_id : ${options.deviceId}`,
    `recipe_id : ${options.recipeId}`,
    `recipe_title : ${options.title}`,
  ].join('\n');
  return `mailto:${options.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
