import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validarDestinoDevelopment } from './destino-development.mjs';

const casos = [
  [
    {
      "DATABASE_URL": "postgresql://u:p@127.0.0.1:5432/zav_dev"
    },
    true
  ],
  [
    {
      "DATABASE_URL": "postgresql://u:p@localhost/zav_dev"
    },
    true
  ],
  [
    {
      "DATABASE_URL": "postgresql://u:p@[::1]/zav_dev"
    },
    true
  ],
  [
    {
      "DATABASE_URL": "postgresql://u:p@qa.example.test/zav?sslmode=require&channel_binding=require",
      "ZAV_DATABASE_HOST_DESARROLLO": "qa.example.test"
    },
    true
  ],
  [
    {
      "DATABASE_URL": "postgresql://u:p@qa.example.test/zav"
    },
    false
  ],
  [
    {
      "DATABASE_URL": "postgresql://u:p@prod.example.test/zav",
      "ZAV_DATABASE_HOST_DESARROLLO": "qa.example.test"
    },
    false
  ],
  [
    {
      "DATABASE_URL": "postgresql://u:p@localhost/zav?host=prod.example.test"
    },
    false
  ],
  [
    {
      "DATABASE_URL": "postgresql://u:p@qa.example.test/zav?port=1234",
      "ZAV_DATABASE_HOST_DESARROLLO": "qa.example.test"
    },
    false
  ],
  [
    {
      "DATABASE_URL": "https://qa.example.test/zav",
      "ZAV_DATABASE_HOST_DESARROLLO": "qa.example.test"
    },
    false
  ],
  [
    {
      "DATABASE_URL": "no-es-url"
    },
    false
  ]
];
for (const [indice, [env, permitido]] of casos.entries()) {
  test('Destino de desarrollo: caso ' + (indice + 1), () => {
    if (permitido) assert.doesNotThrow(() => validarDestinoDevelopment(env));
    else assert.throws(() => validarDestinoDevelopment(env));
  });
}
