import js from '@eslint/js'
import { vueTsConfigs, withVueTs } from '@vue/eslint-config-typescript'
import { globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier/flat'
import vue from 'eslint-plugin-vue'

export default withVueTs(
  globalIgnores(['dist/', 'playwright-report/', 'test-results/']),
  js.configs.recommended,
  vue.configs['flat/essential'],
  vueTsConfigs.recommended,
  prettier,
)
