export const teamToCountryCode: Record<string, string> = {
  'Zimbabwe': 'zw',
  'Sri Lanka': 'lk',
  'Bangladesh': 'bd',
  'India': 'in',
  'Australia': 'au',
  'England': 'gb',
  'Pakistan': 'pk',
  'South Africa': 'za',
  'New Zealand': 'nz',
  'West Indies': 'bb', // Using Barbados as representative
  'Afghanistan': 'af',
  'Ireland': 'ie',
  'Scotland': 'gb-sct',
  'Netherlands': 'nl',
  'Nepal': 'np',
  'UAE': 'ae',
  'Oman': 'om',
  'USA': 'us',
  'Canada': 'ca',
  
  'Tanzania Women': 'tz',
  'Rwanda Women': 'rw',
  'Namibia Women': 'na',
  'Sierra Leone Women': 'sl',
  'Bangladesh Women': 'bd',
  'India Women': 'in',
  'Australia Women': 'au',
  'England Women': 'gb',
  'Pakistan Women': 'pk',
  'South Africa Women': 'za',
  'New Zealand Women': 'nz',
  'West Indies Women': 'bb',
  'Sri Lanka Women': 'lk',
  
  'Kenya': 'ke',
  'Uganda': 'ug',
  'Nigeria': 'ng',
  'Ghana': 'gh',
  'Botswana': 'bw',
  'Malawi': 'mw',
  'Mozambique': 'mz',
  'Eswatini': 'sz',
  'Lesotho': 'ls',
  'Seychelles': 'sc',
  'Gambia': 'gm',
  'Sierra Leone': 'sl',
  'Cameroon': 'cm',
  'St Helena': 'sh',
};

export function getCountryCode(teamName: string): string {
  const normalizedName = teamName
    .replace(/\s+(Women|Men|U19|U16|A|XI)$/i, '')
    .trim();
  
  return teamToCountryCode[normalizedName] || teamToCountryCode[teamName] || 'un'; // 'un' for unknown/default
}

export function getFlagUrl(teamName: string, size: 'w20' | 'w40' | 'w80' = 'w20'): string {
  const countryCode = getCountryCode(teamName);
  return `https://flagcdn.com/${size}/${countryCode}.png`;
}
