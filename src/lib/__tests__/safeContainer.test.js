import { createSafeContainer } from '../safeHtml';

test('un titre contenant du HTML actif est neutralisé avant d\'entrer dans la page', () => {
  const c = createSafeContainer();
  window.__pwned = false;
  c.innerHTML = '<div><img src="x" onerror="window.__pwned=true"><script>window.__pwned=true</script><a href="javascript:alert(1)">x</a>Titre</div>';
  expect(c.querySelector('script')).toBeNull();
  expect(c.querySelector('img').getAttribute('onerror')).toBeNull();
  expect(c.querySelector('a').getAttribute('href')).toBeNull();
  expect(c.textContent).toContain('Titre');
  expect(window.__pwned).toBe(false);
});
