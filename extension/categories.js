function getPromptSections(customSections, prompts) {
  const sections = new Map(PROMPTY_BUILTIN_SECTIONS.map(section => [section.id, section]));
  for (const section of customSections) sections.set(section.id, section);
  for (const prompt of prompts) {
    if (!sections.has(prompt.category)) {
      sections.set(prompt.category, { id: prompt.category, label: prompt.category });
    }
  }
  return [...sections.values()];
}
