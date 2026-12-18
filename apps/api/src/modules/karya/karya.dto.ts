import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  JobAssignmentStatus,
  JobDeliverableType,
  JobDisputeStatus,
  JobFundingStatus,
  JobPaymentStatus,
  JobReviewDecision,
  JobStatus,
  PartnerStatus,
  UserSkillSource,
} from '../../generated/prisma/enums.js';

export const assignmentRoleViews = ['WORKER', 'PARTNER'] as const;
export type AssignmentRoleView = (typeof assignmentRoleViews)[number];

export const assignmentStages = ['ACTIVE', 'REVIEW', 'COMPLETE'] as const;
export type AssignmentStage = (typeof assignmentStages)[number];

export const partnerDecisions = ['APPROVE', 'SUSPEND'] as const;
export type PartnerDecision = (typeof partnerDecisions)[number];

export const adminJobDecisions = [
  'APPROVE',
  'REQUEST_CHANGES',
  'CANCEL',
] as const;
export type AdminJobDecision = (typeof adminJobDecisions)[number];

export const adminDisputeTargets = [
  'PREVIOUS',
  'AWAITING_PAYMENT',
  'CANCELLED',
] as const;
export type AdminDisputeTarget = (typeof adminDisputeTargets)[number];

export const uploadPurposes = [
  'KARYA_SUBMISSION',
  'KARYA_PAYMENT_PROOF',
] as const;
export type UploadPurpose = (typeof uploadPurposes)[number];

export const karyaReasonCodes = [
  'PARTNER_VERIFIED',
  'PARTNER_SUSPENDED',
  'FUNDING_VERIFIED',
  'FUNDING_MISSING',
  'TERMS_INCOMPLETE',
  'DEADLINE_INVALID',
  'POLICY_VIOLATION',
  'PARTNER_CLOSED',
  'OTHER',
] as const;
export type KaryaReasonCode = (typeof karyaReasonCodes)[number];

export class KaryaPageQueryDto {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 50, default: 20 })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && /^\d{1,2}$/.test(value) ? Number(value) : value,
  )
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 20;

  @ApiPropertyOptional({ type: String, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  cursor?: string;
}

export class PartnerJobsQueryDto extends KaryaPageQueryDto {
  @ApiPropertyOptional({ enum: JobStatus })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;
}

export const karyaJobSorts = ['NEWEST', 'OLDEST', 'PRICE_ASC', 'PRICE_DESC', 'DURATION_ASC', 'DURATION_DESC'] as const;
export type KaryaJobSort = typeof karyaJobSorts[number];

export class KaryaJobsQueryDto extends KaryaPageQueryDto {
  @ApiPropertyOptional({ enum: karyaJobSorts })
  @IsOptional()
  @IsIn(karyaJobSorts)
  sort?: KaryaJobSort;

  @ApiPropertyOptional({ type: String, maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  q?: string;

  @ApiPropertyOptional({ type: String, maxLength: 48 })
  @IsOptional()
  @IsString()
  @MaxLength(48)
  skillCode?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  demoOnly?: boolean;
}

export class KaryaAssignmentsQueryDto extends KaryaPageQueryDto {
  @ApiPropertyOptional({ enum: assignmentRoleViews })
  @IsOptional()
  @IsIn(assignmentRoleViews)
  roleView?: AssignmentRoleView;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  jobId?: string;

  @ApiPropertyOptional({ enum: JobAssignmentStatus })
  @IsOptional()
  @IsEnum(JobAssignmentStatus)
  status?: JobAssignmentStatus;

  @ApiPropertyOptional({ enum: assignmentStages })
  @IsOptional()
  @IsIn(assignmentStages)
  stage?: AssignmentStage;
}

export class AdminPartnersQueryDto extends KaryaPageQueryDto {
  @ApiPropertyOptional({ enum: PartnerStatus })
  @IsOptional()
  @IsEnum(PartnerStatus)
  status?: PartnerStatus;
}

export class AdminJobsQueryDto extends KaryaPageQueryDto {
  @ApiPropertyOptional({ enum: JobStatus, default: 'REVIEW' })
  @IsOptional()
  @IsEnum(JobStatus)
  status?: JobStatus;
}

export class AdminDisputesQueryDto extends KaryaPageQueryDto {
  @ApiPropertyOptional({ enum: JobDisputeStatus, default: 'OPEN' })
  @IsOptional()
  @IsEnum(JobDisputeStatus)
  status?: JobDisputeStatus;
}

export class SubmissionFileInputDto {
  @ApiProperty({
    type: String,
    maxLength: 512,
    example: 'karya/assignments/<assignmentId>/submissions/hasil-v1.pdf',
  })
  @IsString()
  @Length(1, 512)
  objectKey!: string;

  @ApiProperty({ type: String, maxLength: 120, example: 'application/pdf' })
  @IsString()
  @Length(3, 120)
  mime!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 10485760 })
  @IsInt()
  @Min(1)
  @Max(10_485_760)
  sizeBytes!: number;
}

export class CreateSubmissionDto {
  @ApiPropertyOptional({ type: String, maxLength: 10000 })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  textBody?: string;

  @ApiPropertyOptional({ type: [SubmissionFileInputDto], maxItems: 5 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => SubmissionFileInputDto)
  files?: SubmissionFileInputDto[];
}

export class ReviewSubmissionDto {
  @ApiProperty({ enum: JobReviewDecision })
  @IsEnum(JobReviewDecision)
  decision!: JobReviewDecision;

  @ApiPropertyOptional({ type: String, maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reason?: string;
}

export class OpenDisputeDto {
  @ApiProperty({ type: String, minLength: 10, maxLength: 2000 })
  @IsString()
  @Length(10, 2000)
  reason!: string;
}

export class ResolveDisputeDto {
  @ApiProperty({ enum: adminDisputeTargets })
  @IsIn(adminDisputeTargets)
  targetStatus!: AdminDisputeTarget;

  @ApiProperty({ type: String, minLength: 10, maxLength: 2000 })
  @IsString()
  @Length(10, 2000)
  resolution!: string;
}

export class ApplyPartnerProfileDto {
  @ApiPropertyOptional({ type: String, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  logoObjectKey?: string;

  @ApiProperty({ type: String, minLength: 2, maxLength: 120 })
  @IsString()
  @Length(2, 120)
  displayName!: string;

  @ApiProperty({ type: String, minLength: 10, maxLength: 1000 })
  @IsString()
  @Length(10, 1000)
  description!: string;

  @ApiPropertyOptional({ type: Boolean, default: true })
  @IsOptional()
  @IsBoolean()
  demoOnly?: boolean;
}

export class SkillRequirementInputDto {
  @ApiProperty({ type: String, maxLength: 48 })
  @IsString()
  @Length(2, 48)
  skillCode!: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 4, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(4)
  minLevel?: number;
}

export class CreatePartnerJobDto {
  @ApiPropertyOptional({ type: String, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  coverObjectKey?: string;

  @ApiProperty({ type: String, minLength: 5, maxLength: 160 })
  @IsString()
  @Length(5, 160)
  title!: string;

  @ApiProperty({ type: String, minLength: 10, maxLength: 2000 })
  @IsString()
  @Length(10, 2000)
  description!: string;

  @ApiProperty({ type: String, minLength: 10, maxLength: 4000 })
  @IsString()
  @Length(10, 4000)
  instructions!: string;

  @ApiProperty({ enum: JobDeliverableType })
  @IsEnum(JobDeliverableType)
  deliverableType!: JobDeliverableType;

  @ApiProperty({ type: String, minLength: 10, maxLength: 2000 })
  @IsString()
  @Length(10, 2000)
  acceptanceCriteria!: string;

  @ApiProperty({ type: 'integer', minimum: 5, maximum: 10080 })
  @IsInt()
  @Min(5)
  @Max(10080)
  estimatedMinutes!: number;

  @ApiProperty({
    type: String,
    example: '20000',
    description: 'Tarif IDR bulat dalam bentuk string desimal tanpa float.',
  })
  @IsString()
  @Matches(/^\d{1,12}$/)
  rewardIdr!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 1000 })
  @IsInt()
  @Min(1)
  @Max(1000)
  quota!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  @IsDateString()
  deadlineAt!: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 0, maximum: 5, default: 2 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5)
  revisionLimit?: number;

  @ApiProperty({ type: String, minLength: 5, maxLength: 1000 })
  @IsString()
  @Length(5, 1000)
  paymentCommitment!: string;

  @ApiPropertyOptional({ type: Boolean, default: true })
  @IsOptional()
  @IsBoolean()
  demoOnly?: boolean;

  @ApiPropertyOptional({ type: [SkillRequirementInputDto], maxItems: 5 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => SkillRequirementInputDto)
  skillRequirements?: SkillRequirementInputDto[];
}

export class UpdatePartnerJobDto {
  @ApiPropertyOptional({ type: String, maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  coverObjectKey?: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2147483647 })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  revision!: number;

  @ApiPropertyOptional({ type: String, minLength: 5, maxLength: 160 })
  @IsOptional()
  @IsString()
  @Length(5, 160)
  title?: string;

  @ApiPropertyOptional({ type: String, minLength: 10, maxLength: 2000 })
  @IsOptional()
  @IsString()
  @Length(10, 2000)
  description?: string;

  @ApiPropertyOptional({ type: String, minLength: 10, maxLength: 4000 })
  @IsOptional()
  @IsString()
  @Length(10, 4000)
  instructions?: string;

  @ApiPropertyOptional({ enum: JobDeliverableType })
  @IsOptional()
  @IsEnum(JobDeliverableType)
  deliverableType?: JobDeliverableType;

  @ApiPropertyOptional({ type: String, minLength: 10, maxLength: 2000 })
  @IsOptional()
  @IsString()
  @Length(10, 2000)
  acceptanceCriteria?: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 5, maximum: 10080 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(10080)
  estimatedMinutes?: number;

  @ApiPropertyOptional({ type: String, example: '20000' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,12}$/)
  rewardIdr?: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 1000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  quota?: number;

  @ApiPropertyOptional({ type: String, format: 'date-time' })
  @IsOptional()
  @IsDateString()
  deadlineAt?: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 0, maximum: 5 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5)
  revisionLimit?: number;

  @ApiPropertyOptional({ type: String, minLength: 5, maxLength: 1000 })
  @IsOptional()
  @IsString()
  @Length(5, 1000)
  paymentCommitment?: string;

  @ApiPropertyOptional({ type: [SkillRequirementInputDto], maxItems: 5 })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(5)
  @ValidateNested({ each: true })
  @Type(() => SkillRequirementInputDto)
  skillRequirements?: SkillRequirementInputDto[];
}

export class ClosePartnerJobDto {
  @ApiProperty({ enum: karyaReasonCodes, example: 'PARTNER_CLOSED' })
  @IsIn(karyaReasonCodes)
  reasonCode!: KaryaReasonCode;
}

export class AdminPartnerDecisionDto {
  @ApiProperty({ enum: partnerDecisions })
  @IsIn(partnerDecisions)
  decision!: PartnerDecision;

  @ApiProperty({ enum: karyaReasonCodes, example: 'PARTNER_VERIFIED' })
  @IsIn(karyaReasonCodes)
  reasonCode!: KaryaReasonCode;
}

export class AdminJobDecisionDto {
  @ApiProperty({ enum: adminJobDecisions })
  @IsIn(adminJobDecisions)
  decision!: AdminJobDecision;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, description: 'The job revision inspected by the reviewer.' })
  @IsOptional()
  @IsInt()
  @Min(1)
  revision?: number;

  @ApiPropertyOptional({ enum: JobFundingStatus })
  @IsOptional()
  @IsEnum(JobFundingStatus)
  fundingStatus?: JobFundingStatus;

  @ApiProperty({ enum: karyaReasonCodes, example: 'FUNDING_VERIFIED' })
  @IsIn(karyaReasonCodes)
  reasonCode!: KaryaReasonCode;

  @ApiPropertyOptional({ type: String, maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class SkillItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional() category?: string;
}

export class SkillCategoryDto {
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
}

export class AdminKaryaSkillDto extends SkillItemDto {
  @ApiProperty({ type: String, nullable: true }) categoryCode!: string | null;
  @ApiProperty() active!: boolean;
}

export class SkillCatalogDto {
  @ApiProperty({ type: [SkillCategoryDto] }) categories!: SkillCategoryDto[];
  @ApiProperty({ type: [AdminKaryaSkillDto] }) skills!: AdminKaryaSkillDto[];
}

export class SkillCatalogEnvelopeDto {
  @ApiProperty({ type: SkillCatalogDto }) data!: SkillCatalogDto;
}

export class SaveSkillCategoryDto {
  @ApiProperty({ minLength: 2, maxLength: 100 })
  @IsString()
  @Length(2, 100)
  name!: string;
}

export class SaveKaryaSkillDto extends SaveSkillCategoryDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[A-Z][A-Z0-9_]{1,47}$/)
  categoryCode!: string;

  @ApiProperty()
  @IsBoolean()
  active!: boolean;
}

export class KaryaLevelDto {
  @ApiProperty({ type: Number, minimum: 0 }) level!: number;
  @ApiProperty({ type: Number, minimum: 0 }) checkinDays!: number;
  @ApiProperty({ type: Number, minimum: 0 }) completedAssignments!: number;
  @ApiProperty({ type: String, nullable: true }) maximumRewardIdr!: string | null;
  @ApiProperty({ type: Number, nullable: true }) nextLevelDays!: number | null;
  @ApiProperty() showInCommunity!: boolean;
}

export class KaryaLevelEnvelopeDto {
  @ApiProperty({ type: KaryaLevelDto }) data!: KaryaLevelDto;
}

export class SetKaryaLevelVisibilityDto {
  @ApiProperty()
  @IsBoolean()
  showInCommunity!: boolean;
}

export class KaryaEarningsDto {
  @ApiProperty({ type: String, example: '350000' }) confirmedIncomeIdr!: string;
}

export class KaryaEarningsEnvelopeDto {
  @ApiProperty({ type: KaryaEarningsDto }) data!: KaryaEarningsDto;
}

export class SkillListEnvelopeDto {
  @ApiProperty({ type: [SkillItemDto] }) data!: SkillItemDto[];
}

export class JobSkillRequirementDto {
  @ApiProperty() skillCode!: string;
  @ApiProperty() skillName!: string;
  @ApiProperty({ type: 'integer' }) minLevel!: number;
}

export class PartnerSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty() demoOnly!: boolean;
  @ApiProperty({ enum: PartnerStatus }) status!: PartnerStatus;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) verifiedAt!: string | null;
}

export class PartnerProfileDto extends PartnerSummaryDto {
  @ApiPropertyOptional({ type: Boolean }) hasLogo?: boolean;
  @ApiProperty({ format: 'uuid' }) ownerId!: string;
  @ApiProperty() ownerUsername!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ type: String, nullable: true }) reviewReasonCode!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class PartnerProfileEnvelopeDto {
  @ApiProperty({ type: PartnerProfileDto }) data!: PartnerProfileDto;
}

export class PartnerDashboardSummaryDto {
  @ApiProperty({ type: 'integer', minimum: 0 }) totalJobs!: number;
  @ApiProperty({ type: 'integer', minimum: 0 }) openJobs!: number;
  @ApiProperty({ type: 'integer', minimum: 0 }) inProgressAssignments!: number;
  @ApiProperty({ type: 'integer', minimum: 0 }) incomingAssignments!: number;
}

export class PartnerDashboardSummaryEnvelopeDto {
  @ApiProperty({ type: PartnerDashboardSummaryDto }) data!: PartnerDashboardSummaryDto;
}

export class KaryaCursorMetaDto {
  @ApiPropertyOptional()
  nextCursor?: string;
}

export class PartnerListEnvelopeDto {
  @ApiProperty({ type: [PartnerProfileDto] }) data!: PartnerProfileDto[];
  @ApiPropertyOptional({ type: KaryaCursorMetaDto }) meta?: KaryaCursorMetaDto;
}

export class JobSkillMatchDto {
  @ApiProperty({ type: 'integer' }) matchedCount!: number;
  @ApiProperty({ type: 'integer' }) totalRequired!: number;
  @ApiProperty() eligible!: boolean;
}

export class KaryaJobItemDto {
  @ApiPropertyOptional({ type: Boolean }) hasCover?: boolean;
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) partnerId!: string;
  @ApiProperty({ type: PartnerSummaryDto }) partner!: PartnerSummaryDto;
  @ApiProperty() title!: string;
  @ApiProperty() description!: string;
  @ApiProperty() instructions!: string;
  @ApiProperty({ enum: JobDeliverableType }) deliverableType!: JobDeliverableType;
  @ApiProperty() acceptanceCriteria!: string;
  @ApiProperty({ type: 'integer' }) estimatedMinutes!: number;
  @ApiProperty({ type: String, example: '20000' }) rewardIdr!: string;
  @ApiProperty({ type: 'integer' }) quota!: number;
  @ApiProperty({ type: 'integer' }) claimedCount!: number;
  @ApiProperty({ type: 'integer' }) remainingSlots!: number;
  @ApiProperty({ type: String, format: 'date-time' }) deadlineAt!: string;
  @ApiProperty({ type: 'integer' }) revisionLimit!: number;
  @ApiProperty() paymentCommitment!: string;
  @ApiProperty({ enum: JobFundingStatus }) fundingStatus!: JobFundingStatus;
  @ApiProperty() fundingLabel!: string;
  @ApiProperty({ enum: JobStatus }) status!: JobStatus;
  @ApiProperty() demoOnly!: boolean;
  @ApiProperty() isClaimable!: boolean;
  @ApiPropertyOptional({ type: Boolean }) ownedByViewer?: boolean;
  @ApiProperty() nonEscrowNotice!: string;
  @ApiProperty({ type: 'integer' }) revision!: number;
  @ApiProperty({ type: String, nullable: true }) reviewReasonCode!: string | null;
  @ApiProperty({ type: String, nullable: true }) reviewNote!: string | null;
  @ApiProperty({ type: [JobSkillRequirementDto] }) skills!: JobSkillRequirementDto[];
  @ApiPropertyOptional({ type: JobSkillMatchDto }) skillMatch?: JobSkillMatchDto;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class KaryaJobEnvelopeDto {
  @ApiProperty({ type: KaryaJobItemDto }) data!: KaryaJobItemDto;
}

export class KaryaJobListEnvelopeDto {
  @ApiProperty({ type: [KaryaJobItemDto] }) data!: KaryaJobItemDto[];
  @ApiPropertyOptional({ type: KaryaCursorMetaDto }) meta?: KaryaCursorMetaDto;
}

export class JobStatusEventDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid', nullable: true }) actorId!: string | null;
  @ApiProperty({ enum: JobAssignmentStatus, nullable: true }) fromStatus!: JobAssignmentStatus | null;
  @ApiProperty({ enum: JobAssignmentStatus }) toStatus!: JobAssignmentStatus;
  @ApiProperty() reasonCode!: string;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class JobSubmissionFileDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() objectKey!: string;
  @ApiProperty() mime!: string;
  @ApiProperty({ type: String, example: '102400' }) sizeBytes!: string;
}

export class JobReviewDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) reviewerId!: string;
  @ApiProperty({ enum: JobReviewDecision }) decision!: JobReviewDecision;
  @ApiProperty({ type: String, nullable: true }) reason!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
}

export class JobSubmissionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ type: 'integer' }) version!: number;
  @ApiProperty({ type: String, nullable: true }) textBody!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) submittedAt!: string;
  @ApiProperty({ type: [JobSubmissionFileDto] }) files!: JobSubmissionFileDto[];
  @ApiProperty({ type: JobReviewDto, nullable: true }) review!: JobReviewDto | null;
}

export class JobPaymentSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ type: String, example: '20000' }) amountIdr!: string;
  @ApiProperty({ enum: JobPaymentStatus }) status!: JobPaymentStatus;
  @ApiProperty({ type: String, nullable: true }) proofObjectKey!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) paidClaimedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) confirmedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class JobDisputeItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) assignmentId!: string;
  @ApiProperty({ format: 'uuid' }) openedBy!: string;
  @ApiProperty() openedByUsername!: string;
  @ApiProperty({ enum: JobAssignmentStatus }) previousStatus!: JobAssignmentStatus;
  @ApiProperty() reason!: string;
  @ApiProperty({ enum: JobDisputeStatus }) status!: JobDisputeStatus;
  @ApiProperty({ type: String, nullable: true }) resolution!: string | null;
  @ApiProperty({ format: 'uuid', nullable: true }) resolvedBy!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) resolvedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: string;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class AdminDisputeItemDto extends JobDisputeItemDto {
  @ApiProperty({ format: 'uuid' }) jobId!: string;
  @ApiProperty() jobTitle!: string;
  @ApiProperty({ enum: JobAssignmentStatus }) assignmentStatus!: JobAssignmentStatus;
  @ApiProperty() workerUsername!: string;
  @ApiProperty() partnerDisplayName!: string;
  @ApiProperty({ type: String, example: '20000' }) rewardSnapshot!: string;
  @ApiProperty() demoOnlySnapshot!: boolean;
}

export class JobDisputeEnvelopeDto {
  @ApiProperty({ type: JobDisputeItemDto }) data!: JobDisputeItemDto;
}

export class AdminDisputeEnvelopeDto {
  @ApiProperty({ type: AdminDisputeItemDto }) data!: AdminDisputeItemDto;
}

export class AdminDisputeListEnvelopeDto {
  @ApiProperty({ type: [AdminDisputeItemDto] }) data!: AdminDisputeItemDto[];
  @ApiPropertyOptional({ type: KaryaCursorMetaDto }) meta?: KaryaCursorMetaDto;
}

export class KaryaAssignmentItemDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) jobId!: string;
  @ApiProperty({ format: 'uuid' }) partnerId!: string;
  @ApiProperty({ type: PartnerSummaryDto }) partner!: PartnerSummaryDto;
  @ApiProperty({ format: 'uuid' }) workerId!: string;
  @ApiProperty() workerUsername!: string;
  @ApiProperty({ enum: JobAssignmentStatus }) status!: JobAssignmentStatus;
  @ApiProperty() titleSnapshot!: string;
  @ApiProperty() instructionsSnapshot!: string;
  @ApiProperty({ enum: JobDeliverableType }) deliverableTypeSnapshot!: JobDeliverableType;
  @ApiProperty() criteriaSnapshot!: string;
  @ApiProperty({ type: String, example: '20000' }) rewardSnapshot!: string;
  @ApiProperty({ type: String, format: 'date-time' }) deadlineSnapshot!: string;
  @ApiProperty({ type: 'integer' }) revisionLimitSnapshot!: number;
  @ApiProperty() paymentCommitmentSnapshot!: string;
  @ApiProperty() demoOnlySnapshot!: boolean;
  @ApiProperty({ enum: JobFundingStatus }) fundingStatusSnapshot!: JobFundingStatus;
  @ApiProperty() fundingLabel!: string;
  @ApiProperty() nonEscrowNotice!: string;
  @ApiProperty({ type: 'integer' }) revisionsUsed!: number;
  @ApiProperty({ type: String, format: 'date-time' }) assignedAt!: string;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) startedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) expiresAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
  @ApiPropertyOptional({ type: [JobStatusEventDto] }) events?: JobStatusEventDto[];
  @ApiPropertyOptional({ type: [JobSubmissionDto] }) submissions?: JobSubmissionDto[];
  @ApiPropertyOptional({ type: JobPaymentSummaryDto, nullable: true }) payment?: JobPaymentSummaryDto | null;
  @ApiPropertyOptional({ type: [JobDisputeItemDto] }) disputes?: JobDisputeItemDto[];
}

export class KaryaAssignmentEnvelopeDto {
  @ApiProperty({ type: KaryaAssignmentItemDto }) data!: KaryaAssignmentItemDto;
}

export class KaryaAssignmentListEnvelopeDto {
  @ApiProperty({ type: [KaryaAssignmentItemDto] }) data!: KaryaAssignmentItemDto[];
  @ApiPropertyOptional({ type: KaryaCursorMetaDto }) meta?: KaryaCursorMetaDto;
}

export class SignUploadDto {
  @ApiProperty({ enum: uploadPurposes })
  @IsIn(uploadPurposes)
  purpose!: UploadPurpose;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  assignmentId!: string;

  @ApiProperty({ type: String, minLength: 3, maxLength: 120, example: 'hasil-v1.pdf' })
  @IsString()
  @Length(3, 120)
  fileName!: string;

  @ApiProperty({ type: String, minLength: 3, maxLength: 120, example: 'application/pdf' })
  @IsString()
  @Length(3, 120)
  mime!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 10485760 })
  @IsInt()
  @Min(1)
  @Max(10_485_760)
  sizeBytes!: number;
}

export class SignedUploadDto {
  @ApiProperty() objectKey!: string;
  @ApiProperty() uploadUrl!: string;
  @ApiProperty() token!: string;
  @ApiProperty({
    type: 'integer',
    description:
      'Petunjuk TTL UI dalam detik. Masa berlaku token signed upload aktual diatur oleh penyedia storage.',
  })
  expiresInSeconds!: number;
  @ApiProperty({ type: 'integer' }) maxBytes!: number;
}

export class SignedUploadEnvelopeDto {
  @ApiProperty({ type: SignedUploadDto }) data!: SignedUploadDto;
}

export class SignDownloadDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  assignmentId!: string;

  @ApiProperty({ type: String, minLength: 1, maxLength: 512 })
  @IsString()
  @Length(1, 512)
  objectKey!: string;
}

export class SignedDownloadDto {
  @ApiProperty() objectKey!: string;
  @ApiProperty() downloadUrl!: string;
  @ApiProperty({ type: 'integer' }) expiresInSeconds!: number;
}

export class SignedDownloadEnvelopeDto {
  @ApiProperty({ type: SignedDownloadDto }) data!: SignedDownloadDto;
}

export class SubmitPaymentProofDto {
  @ApiProperty({
    type: String,
    minLength: 1,
    maxLength: 512,
    example: 'karya/assignments/<assignmentId>/payment-proof/<uuid>-bukti.png',
  })
  @IsString()
  @Length(1, 512)
  proofObjectKey!: string;

  @ApiProperty({
    type: String,
    example: '20000',
    description: 'Nominal IDR bulat dalam bentuk string desimal, wajib sama persis dengan rewardSnapshot.',
  })
  @IsString()
  @Matches(/^\d{1,12}$/)
  amountIdr!: string;
}

export class UpsertUserSkillDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 4,
    description: 'Level keterampilan (self-declared dibatasi 1..2; level lebih tinggi berasal dari pekerjaan terverifikasi).',
  })
  @IsInt()
  @Min(1)
  @Max(4)
  level!: number;
}

export class UserSkillItemDto {
  @ApiProperty({ format: 'uuid' }) skillId!: string;
  @ApiProperty() skillCode!: string;
  @ApiProperty() skillName!: string;
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 4 }) level!: number;
  @ApiProperty({ enum: UserSkillSource }) source!: UserSkillSource;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) verifiedAt!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: string;
}

export class UserSkillEnvelopeDto {
  @ApiProperty({ type: UserSkillItemDto }) data!: UserSkillItemDto;
}

export class UserSkillListEnvelopeDto {
  @ApiProperty({ type: [UserSkillItemDto] }) data!: UserSkillItemDto[];
}

export class DeleteUserSkillResultDto {
  @ApiProperty() deleted!: boolean;
  @ApiProperty() skillCode!: string;
}

export class DeleteUserSkillEnvelopeDto {
  @ApiProperty({ type: DeleteUserSkillResultDto }) data!: DeleteUserSkillResultDto;
}

export const karyaImageKinds = ['PARTNER_LOGO', 'JOB_COVER'] as const;
export type KaryaImageKind = (typeof karyaImageKinds)[number];

export class UploadKaryaImageDto {
  @ApiProperty({ enum: karyaImageKinds })
  @IsIn(karyaImageKinds)
  kind!: KaryaImageKind;
}

export class KaryaImageObjectDto {
  @ApiProperty() objectKey!: string;
}

export class KaryaImageUploadEnvelopeDto {
  @ApiProperty({ type: () => KaryaImageObjectDto }) data!: KaryaImageObjectDto;
}

export class UpdatePartnerLogoDto {
  @ApiProperty({ type: String, maxLength: 200 })
  @IsString()
  @Length(1, 200)
  logoObjectKey!: string;
}
