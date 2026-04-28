require('dotenv').config();

const baseUrl = process.argv[2] || `http://localhost:${process.env.PORT || 3000}`;
const apiKey = process.argv[3] || process.env.SMOKE_TEST_API_KEY;

if (!apiKey) {
  console.error('Provide an API key as the second argument or SMOKE_TEST_API_KEY in .env');
  process.exit(1);
}

async function call(pathname) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    headers: {
      'X-API-Key': apiKey
    }
  });

  const json = await response.json();
  return {
    status: response.status,
    pathname,
    body: json
  };
}

async function main() {
  const results = [];

  results.push(await call('/health'));
  results.push(await call('/v1/states'));
  results.push(await call('/v1/autocomplete?q=kochi&hierarchyLevel=village'));

  console.log(JSON.stringify(results, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
