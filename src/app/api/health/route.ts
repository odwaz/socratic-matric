import { getBedrockRegion, getConfiguredPanelModels } from '@/lib/bedrock-panel'
import { isS3Configured } from '@/lib/s3-storage'

export async function GET() {
  const models = getConfiguredPanelModels()
  return Response.json({
    status: 'ok',
    service: 'socratic-matric',
    amplifyBackendConfigured: Boolean(
      process.env.AMPLIFY_BACKEND_URL && process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY
    ),
    bedrockRegion: getBedrockRegion(),
    bedrockPanelModels: models.map((m) => ({ id: m.id, label: m.label })),
    s3HandwritingUploadsConfigured: isS3Configured(),
    timestamp: new Date().toISOString(),
  })
}
