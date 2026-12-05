import { ApiProperty } from '@nestjs/swagger';
import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PreviewCollectionRuleDto } from './collectionRule.dto.js';

export class PreviewCollectionDto {
  @ApiProperty({
    type: () => [PreviewCollectionRuleDto],
    description: 'Array of collection rules with conditions to evaluate',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PreviewCollectionRuleDto)
  collectionRules: PreviewCollectionRuleDto[];
}

/*
Reference SQL logic:
WITH input_rules AS (
    SELECT
        r.ordinality AS rule_order,
        r.rule->>'targetType' AS target_type,
        r.rule->>'actionType' AS action_type,
        r.rule->>'matchType' AS match_type,
        (r.rule->>'priority')::int AS priority,
        r.rule->'conditions' AS conditions
    FROM jsonb_array_elements($1::jsonb)
         WITH ORDINALITY AS r(rule, ordinality)
),
...
*/
