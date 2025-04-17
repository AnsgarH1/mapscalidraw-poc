import antfu from '@antfu/eslint-config'
import pluginSonarJs from 'eslint-plugin-sonarjs'

export default antfu({
  react: true,
}, { plugins: [pluginSonarJs] })
