/**
 * Model routing utility for custom endpoints
 * Automatically routes certain models to appropriate gateways
 */

/**
 * Get the appropriate base URL for a given model
 * Returns undefined to use the default OpenAI endpoint
 */
export function getModelBaseUrl(model: string): string | undefined {
  // Route AWS Bedrock models to the Bedrock gateway
  if (
    model.startsWith('aws/') ||
    model.startsWith('openai.gpt-oss') ||
    model.startsWith('anthropic.claude')
  ) {
    return (
      process.env.AWS_BEDROCK_ENDPOINT ||
      'https://bedrock-openai-gateway.devaws.medeanalytics.zone/api/v1'
    )
  }

  // Add more routing rules here as needed
  // Example: Route other custom models to different gateways
  // if (model.startsWith('custom.')) {
  //   return 'https://my-custom-gateway.com/v1'
  // }

  // Use default OpenAI endpoint for standard models
  return undefined
}

/**
 * Check if a model requires a custom endpoint
 */
export function requiresCustomEndpoint(model: string): boolean {
  return getModelBaseUrl(model) !== undefined
}

/**
 * Get environment variable for AWS Bedrock endpoint
 */
export function getBedrockEndpoint(): string {
  return (
    process.env.AWS_BEDROCK_ENDPOINT || 'https://bedrock-openai-gateway.devaws.medeanalytics.zone'
  )
}

/**
 * Normalize AWS model name by stripping the aws/ prefix for the actual API call
 * The UI uses aws/ prefix but the backend gateway expects the original Bedrock model name
 */
export function normalizeAwsModelName(model: string): string {
  if (model.startsWith('aws/')) {
    return model.substring(4) // Remove 'aws/' prefix
  }
  return model
}
