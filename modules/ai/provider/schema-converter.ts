import { z } from 'zod'

/**
 * Converts a ZodObject schema into a Gemini-compatible OpenAPI / JSON Schema.
 */
export function zodToJsonSchema(schema: z.ZodType<unknown>): Record<string, unknown> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const def = (schema as any)._def

  if (def.typeName === 'ZodObject') {
    const properties: Record<string, unknown> = {}
    const required: string[] = []

    const shape = typeof def.shape === 'function' ? def.shape() : def.shape
    for (const [key, propSchema] of Object.entries(shape)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pDef = (propSchema as any)._def
      let isOptional = false
      let innerDef = pDef

      if (pDef.typeName === 'ZodOptional' || pDef.typeName === 'ZodDefault') {
        isOptional = true
        innerDef = pDef.innerType?._def || pDef
      }

      properties[key] = convertPrimitive(innerDef)

      if (!isOptional) {
        required.push(key)
      }
    }

    return {
      type: 'OBJECT',
      properties,
      required: required.length > 0 ? required : undefined,
    }
  }

  return { type: 'OBJECT', properties: {} }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function convertPrimitive(def: any): Record<string, unknown> {
  if (def.typeName === 'ZodString') {
    return { type: 'STRING' }
  }
  if (def.typeName === 'ZodNumber') {
    return { type: 'NUMBER' }
  }
  if (def.typeName === 'ZodBoolean') {
    return { type: 'BOOLEAN' }
  }
  if (def.typeName === 'ZodEnum') {
    return {
      type: 'STRING',
      enum: def.values,
    }
  }
  if (def.typeName === 'ZodArray') {
    return {
      type: 'ARRAY',
      items: convertPrimitive(def.type._def),
    }
  }
  if (def.typeName === 'ZodDefault') {
    return convertPrimitive(def.innerType._def)
  }
  if (def.typeName === 'ZodOptional') {
    return convertPrimitive(def.innerType._def)
  }
  return { type: 'STRING' }
}
