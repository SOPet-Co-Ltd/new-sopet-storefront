export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  /** A date-time string at UTC, such as 2019-12-03T09:54:33Z, compliant with the date-time format. */
  DateTime: { input: string; output: string };
};

export type AcceptAdminInvitationInput = {
  fullName: Scalars['String']['input'];
  password: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type AcceptStoreMemberInvitationInput = {
  fullName: Scalars['String']['input'];
  password: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type AcceptVendorInvitationInput = {
  fullName: Scalars['String']['input'];
  password: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type ActiveSaleCampaignItemType = {
  __typename?: 'ActiveSaleCampaignItemType';
  campaignId: Scalars['String']['output'];
  campaignName: Scalars['String']['output'];
  compareAtPrice?: Maybe<Scalars['Float']['output']>;
  discountPercent?: Maybe<Scalars['Float']['output']>;
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  priority: Scalars['Int']['output'];
  productId: Scalars['String']['output'];
  variantId?: Maybe<Scalars['String']['output']>;
};

export type AddPaymentMethodInput = {
  cardCipher: Scalars['String']['input'];
  isDefault?: InputMaybe<Scalars['Boolean']['input']>;
};

export type AddProductImageInput = {
  altText?: InputMaybe<Scalars['String']['input']>;
  isThumbnail?: InputMaybe<Scalars['Boolean']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
  url: Scalars['String']['input'];
};

export type AddToCartInput = {
  quantity: Scalars['Int']['input'];
  sessionId?: InputMaybe<Scalars['String']['input']>;
  variantId: Scalars['String']['input'];
};

export type AdminAuditLogConnection = {
  __typename?: 'AdminAuditLogConnection';
  items: Array<AdminAuditLogType>;
  pagination: PaginationMeta;
};

export type AdminAuditLogFilterInput = {
  action?: InputMaybe<Scalars['String']['input']>;
  actorId?: InputMaybe<Scalars['String']['input']>;
  actorType?: InputMaybe<Scalars['String']['input']>;
  fromDate?: InputMaybe<Scalars['DateTime']['input']>;
  requestId?: InputMaybe<Scalars['String']['input']>;
  resourceType?: InputMaybe<Scalars['String']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  toDate?: InputMaybe<Scalars['DateTime']['input']>;
};

export type AdminAuditLogType = {
  __typename?: 'AdminAuditLogType';
  action: Scalars['String']['output'];
  actorId?: Maybe<Scalars['String']['output']>;
  actorLabel?: Maybe<Scalars['String']['output']>;
  actorType: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  ipAddress?: Maybe<Scalars['String']['output']>;
  metadata?: Maybe<Scalars['String']['output']>;
  requestId?: Maybe<Scalars['String']['output']>;
  resourceId?: Maybe<Scalars['String']['output']>;
  resourceType: Scalars['String']['output'];
};

export type AdminCustomerConnection = {
  __typename?: 'AdminCustomerConnection';
  items: Array<AdminCustomerType>;
  pagination: PaginationMeta;
};

export type AdminCustomerDetailType = {
  __typename?: 'AdminCustomerDetailType';
  createdAt: Scalars['DateTime']['output'];
  dateOfBirth?: Maybe<Scalars['String']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  insights: AdminCustomerInsightsType;
  isActive: Scalars['Boolean']['output'];
  isGuest: Scalars['Boolean']['output'];
  isVerified: Scalars['Boolean']['output'];
  lastLoginAt?: Maybe<Scalars['DateTime']['output']>;
  phone: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type AdminCustomerInsightsType = {
  __typename?: 'AdminCustomerInsightsType';
  addressCount: Scalars['Int']['output'];
  averageOrderValue: Scalars['Float']['output'];
  favoriteCount: Scalars['Int']['output'];
  lastOrderAt?: Maybe<Scalars['DateTime']['output']>;
  orderCount: Scalars['Int']['output'];
  recentOrders: Array<AdminCustomerRecentOrder>;
  totalSpent: Scalars['Float']['output'];
};

export type AdminCustomerOrderItemSummary = {
  __typename?: 'AdminCustomerOrderItemSummary';
  productName: Scalars['String']['output'];
  quantity: Scalars['Int']['output'];
  subtotal: Scalars['Float']['output'];
  unitPrice: Scalars['Float']['output'];
};

export type AdminCustomerRecentOrder = {
  __typename?: 'AdminCustomerRecentOrder';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  items: Array<AdminCustomerOrderItemSummary>;
  orderNumber: Scalars['String']['output'];
  status: Scalars['String']['output'];
  total: Scalars['Float']['output'];
};

export type AdminCustomerType = {
  __typename?: 'AdminCustomerType';
  createdAt: Scalars['DateTime']['output'];
  dateOfBirth?: Maybe<Scalars['String']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  isGuest: Scalars['Boolean']['output'];
  isVerified: Scalars['Boolean']['output'];
  lastLoginAt?: Maybe<Scalars['DateTime']['output']>;
  phone: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type AdminImportedReviewConnection = {
  __typename?: 'AdminImportedReviewConnection';
  items: Array<AdminImportedReviewType>;
  pagination: PaginationMeta;
};

export type AdminImportedReviewType = {
  __typename?: 'AdminImportedReviewType';
  comment?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  customerName: Scalars['String']['output'];
  id: Scalars['String']['output'];
  images: Array<ReviewImageType>;
  productId: Scalars['String']['output'];
  productName: Scalars['String']['output'];
  productSlug?: Maybe<Scalars['String']['output']>;
  rating: Scalars['Int']['output'];
  source: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type AdminInvitationType = {
  __typename?: 'AdminInvitationType';
  email: Scalars['String']['output'];
  expiresAt: Scalars['String']['output'];
  id: Scalars['String']['output'];
  role: Scalars['String']['output'];
  status: Scalars['String']['output'];
  userExists?: Maybe<Scalars['Boolean']['output']>;
};

export type AdminManualPayoutConnection = {
  __typename?: 'AdminManualPayoutConnection';
  items: Array<AdminManualPayoutType>;
  pagination: PaginationMeta;
};

export type AdminManualPayoutType = {
  __typename?: 'AdminManualPayoutType';
  amount: Scalars['Float']['output'];
  bankAccountName?: Maybe<Scalars['String']['output']>;
  bankAccountNumber?: Maybe<Scalars['String']['output']>;
  bankAccountVerificationStatus?: Maybe<Scalars['String']['output']>;
  bankCode?: Maybe<Scalars['String']['output']>;
  bankName?: Maybe<Scalars['String']['output']>;
  commissionAmount?: Maybe<Scalars['Float']['output']>;
  commissionRate?: Maybe<Scalars['Int']['output']>;
  createdAt: Scalars['DateTime']['output'];
  failureReason?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  netAmount: Scalars['Float']['output'];
  notes?: Maybe<Scalars['String']['output']>;
  processedAt?: Maybe<Scalars['DateTime']['output']>;
  productSold?: Maybe<Scalars['Float']['output']>;
  settlementRail: Scalars['String']['output'];
  shippingFees?: Maybe<Scalars['Float']['output']>;
  status: Scalars['String']['output'];
  storeId: Scalars['String']['output'];
  storeName: Scalars['String']['output'];
};

export type AdminMarkOrderPaidManualInput = {
  externalReference?: InputMaybe<Scalars['String']['input']>;
  note: Scalars['String']['input'];
  orderId: Scalars['String']['input'];
};

export type AdminOrder = {
  __typename?: 'AdminOrder';
  beamChargeId?: Maybe<Scalars['String']['output']>;
  beamTransactionUrl?: Maybe<Scalars['String']['output']>;
  customer?: Maybe<AdminOrderCustomer>;
  order: OrderType;
  stores: Array<AdminOrderStore>;
};

export type AdminOrderConnection = {
  __typename?: 'AdminOrderConnection';
  items: Array<AdminOrder>;
  pagination: PaginationMeta;
};

export type AdminOrderCustomer = {
  __typename?: 'AdminOrderCustomer';
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  phone: Scalars['String']['output'];
};

export type AdminOrderStore = {
  __typename?: 'AdminOrderStore';
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
};

export type AdminStoreConnection = {
  __typename?: 'AdminStoreConnection';
  items: Array<AdminStoreType>;
  pagination: PaginationMeta;
};

export type AdminStoreType = {
  __typename?: 'AdminStoreType';
  address?: Maybe<Scalars['String']['output']>;
  bankAccountName?: Maybe<Scalars['String']['output']>;
  bankAccountNumber?: Maybe<Scalars['String']['output']>;
  bankAccountRejectionReason?: Maybe<Scalars['String']['output']>;
  bankAccountVerificationStatus: Scalars['String']['output'];
  bankCode?: Maybe<Scalars['String']['output']>;
  bankName?: Maybe<Scalars['String']['output']>;
  bannerUrl?: Maybe<Scalars['String']['output']>;
  commissionRate?: Maybe<Scalars['Int']['output']>;
  contactEmail?: Maybe<Scalars['String']['output']>;
  contactPhone?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  logoUrl?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  omiseRecipientFailureMessage?: Maybe<Scalars['String']['output']>;
  omiseRecipientId?: Maybe<Scalars['String']['output']>;
  omiseRecipientStatus: Scalars['String']['output'];
  ownerEmail?: Maybe<Scalars['String']['output']>;
  ownerFullName?: Maybe<Scalars['String']['output']>;
  ownerId: Scalars['String']['output'];
  payoutSchedule: Scalars['String']['output'];
  payoutSchedulePaused: Scalars['Boolean']['output'];
  slug: Scalars['String']['output'];
  status: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type AdminTeamMemberType = {
  __typename?: 'AdminTeamMemberType';
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  role: Scalars['String']['output'];
};

export type AdminVendorActivityType = {
  __typename?: 'AdminVendorActivityType';
  kind: Scalars['String']['output'];
  occurredAt: Scalars['DateTime']['output'];
  orderNumber?: Maybe<Scalars['String']['output']>;
  storeId?: Maybe<Scalars['String']['output']>;
  storeName?: Maybe<Scalars['String']['output']>;
};

export type AdminVendorConnection = {
  __typename?: 'AdminVendorConnection';
  items: Array<AdminVendorListItem>;
  pagination: PaginationMeta;
};

export type AdminVendorDetailType = {
  __typename?: 'AdminVendorDetailType';
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  emailVerified: Scalars['Boolean']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['String']['output'];
  insights: AdminVendorInsightsType;
  isActive: Scalars['Boolean']['output'];
  lastLoginAt?: Maybe<Scalars['DateTime']['output']>;
  role: Scalars['String']['output'];
  stores: Array<AdminVendorStoreType>;
};

export type AdminVendorInsightsType = {
  __typename?: 'AdminVendorInsightsType';
  activities: Array<AdminVendorActivityType>;
  averageOrderValue: Scalars['Float']['output'];
  lastActivityAt?: Maybe<Scalars['DateTime']['output']>;
  lastOrderAt?: Maybe<Scalars['DateTime']['output']>;
  membershipCount: Scalars['Int']['output'];
  memberships: Array<AdminVendorMembershipType>;
  orderCount: Scalars['Int']['output'];
  recentOrders: Array<AdminCustomerRecentOrder>;
  storeCount: Scalars['Int']['output'];
  totalRevenue: Scalars['Float']['output'];
};

export type AdminVendorListItem = {
  __typename?: 'AdminVendorListItem';
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  lastLoginAt?: Maybe<Scalars['DateTime']['output']>;
  role: Scalars['String']['output'];
  storeCount: Scalars['Int']['output'];
};

export type AdminVendorMembershipType = {
  __typename?: 'AdminVendorMembershipType';
  joinedAt: Scalars['DateTime']['output'];
  role: Scalars['String']['output'];
  storeId: Scalars['String']['output'];
  storeName: Scalars['String']['output'];
  storeSlug: Scalars['String']['output'];
  storeStatus: Scalars['String']['output'];
};

export type AdminVendorStoreType = {
  __typename?: 'AdminVendorStoreType';
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type AdminVendorType = {
  __typename?: 'AdminVendorType';
  createdAt: Scalars['DateTime']['output'];
  email: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  lastLoginAt?: Maybe<Scalars['DateTime']['output']>;
  role: Scalars['String']['output'];
  stores: Array<AdminVendorStoreType>;
};

export type ApproveStoreInput = {
  storeId: Scalars['String']['input'];
};

export type AuthTokens = {
  __typename?: 'AuthTokens';
  accessToken: Scalars['String']['output'];
  refreshToken: Scalars['String']['output'];
};

export type BankTransferDetailsType = {
  __typename?: 'BankTransferDetailsType';
  accountName: Scalars['String']['output'];
  accountNumber: Scalars['String']['output'];
  bankName: Scalars['String']['output'];
  branchName?: Maybe<Scalars['String']['output']>;
};

export type BankTransferSettingsType = {
  __typename?: 'BankTransferSettingsType';
  accountName: Scalars['String']['output'];
  accountNumber: Scalars['String']['output'];
  bankName: Scalars['String']['output'];
  branchName?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
};

export type BatchApproveReviewFailureType = {
  __typename?: 'BatchApproveReviewFailureType';
  code: Scalars['String']['output'];
  message: Scalars['String']['output'];
  reviewId: Scalars['String']['output'];
};

export type BatchApproveReviewsResultType = {
  __typename?: 'BatchApproveReviewsResultType';
  approvedCount: Scalars['Int']['output'];
  approvedIds: Array<Scalars['String']['output']>;
  failedCount: Scalars['Int']['output'];
  failures: Array<BatchApproveReviewFailureType>;
};

export type BatchPublishProductFailureType = {
  __typename?: 'BatchPublishProductFailureType';
  code: Scalars['String']['output'];
  message: Scalars['String']['output'];
  productId: Scalars['String']['output'];
};

export type BatchPublishProductsResultType = {
  __typename?: 'BatchPublishProductsResultType';
  failedCount: Scalars['Int']['output'];
  failures: Array<BatchPublishProductFailureType>;
  publishedCount: Scalars['Int']['output'];
  publishedIds: Array<Scalars['String']['output']>;
};

export type BlogFaqInput = {
  answer: Scalars['String']['input'];
  question: Scalars['String']['input'];
};

export type BlogFaqType = {
  __typename?: 'BlogFaqType';
  answer: Scalars['String']['output'];
  question: Scalars['String']['output'];
};

export type BlogPostConnection = {
  __typename?: 'BlogPostConnection';
  items: Array<BlogPostType>;
  pagination: PaginationMeta;
};

export enum BlogPostStatus {
  Draft = 'DRAFT',
  Published = 'PUBLISHED',
}

export type BlogPostType = {
  __typename?: 'BlogPostType';
  authorName: Scalars['String']['output'];
  autoTags: Array<Scalars['String']['output']>;
  bodyMarkdown: Scalars['String']['output'];
  coverImageUrl?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  customJsonLd?: Maybe<Scalars['String']['output']>;
  excerpt: Scalars['String']['output'];
  faqs: Array<BlogFaqType>;
  id: Scalars['String']['output'];
  publishedAt?: Maybe<Scalars['DateTime']['output']>;
  relatedLinkRefs: Array<BlogRelatedLinkRefType>;
  relatedLinks: Array<BlogResolvedRelatedLinkType>;
  seoDescription?: Maybe<Scalars['String']['output']>;
  seoTitle?: Maybe<Scalars['String']['output']>;
  slug: Scalars['String']['output'];
  status: BlogPostStatus;
  tags: Array<Scalars['String']['output']>;
  title: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type BlogPostsQueryInput = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type BlogRelatedLinkInput = {
  targetId: Scalars['String']['input'];
  type: Scalars['String']['input'];
};

export enum BlogRelatedLinkKind {
  Blog = 'BLOG',
  Product = 'PRODUCT',
}

export type BlogRelatedLinkRefType = {
  __typename?: 'BlogRelatedLinkRefType';
  targetId: Scalars['String']['output'];
  type: BlogRelatedLinkKind;
};

export type BlogResolvedRelatedLinkType = {
  __typename?: 'BlogResolvedRelatedLinkType';
  href: Scalars['String']['output'];
  title: Scalars['String']['output'];
  type: BlogRelatedLinkKind;
};

export type BrandType = {
  __typename?: 'BrandType';
  approvalStatus: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  createdBy: Scalars['String']['output'];
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type CartItemType = {
  __typename?: 'CartItemType';
  id: Scalars['String']['output'];
  productVariant?: Maybe<ProductVariantType>;
  quantity: Scalars['Int']['output'];
  variantId: Scalars['String']['output'];
};

export type CartType = {
  __typename?: 'CartType';
  customerId?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  items: Array<CartItemType>;
  sessionId?: Maybe<Scalars['String']['output']>;
  warnings?: Maybe<Array<CartWarningType>>;
};

export type CartWarningType = {
  __typename?: 'CartWarningType';
  code: Scalars['String']['output'];
  message: Scalars['String']['output'];
  variantId?: Maybe<Scalars['String']['output']>;
};

export type CategoryType = {
  __typename?: 'CategoryType';
  approvalStatus: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  createdBy: Scalars['String']['output'];
  id: Scalars['String']['output'];
  imageUrl?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type ChangeCustomerPhoneInput = {
  code: Scalars['String']['input'];
  phone: Scalars['String']['input'];
};

export type ChangePasswordInput = {
  currentPassword: Scalars['String']['input'];
  newPassword: Scalars['String']['input'];
};

export type ConfirmOrderDeliveredInput = {
  guestPayToken?: InputMaybe<Scalars['String']['input']>;
  guestPhone?: InputMaybe<Scalars['String']['input']>;
  orderId: Scalars['String']['input'];
};

export type CreateAddressInput = {
  addressLine1: Scalars['String']['input'];
  addressLine2?: InputMaybe<Scalars['String']['input']>;
  amphoe: Scalars['String']['input'];
  city?: InputMaybe<Scalars['String']['input']>;
  isDefault?: InputMaybe<Scalars['Boolean']['input']>;
  label: Scalars['String']['input'];
  postalCode: Scalars['String']['input'];
  province: Scalars['String']['input'];
  recipientName: Scalars['String']['input'];
  recipientPhone: Scalars['String']['input'];
  tumbon?: InputMaybe<Scalars['String']['input']>;
};

export type CreateBlogPostInput = {
  bodyMarkdown: Scalars['String']['input'];
  coverImageUrl?: InputMaybe<Scalars['String']['input']>;
  customJsonLd?: InputMaybe<Scalars['String']['input']>;
  excerpt: Scalars['String']['input'];
  faqs?: InputMaybe<Array<BlogFaqInput>>;
  relatedLinkRefs?: InputMaybe<Array<BlogRelatedLinkInput>>;
  seoDescription?: InputMaybe<Scalars['String']['input']>;
  seoTitle?: InputMaybe<Scalars['String']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<BlogPostStatus>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  title: Scalars['String']['input'];
};

export type CreateBrandInput = {
  name: Scalars['String']['input'];
};

export type CreateCategoryInput = {
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};

export type CreateEmailContainerInput = {
  htmlShell: Scalars['String']['input'];
  isDefault?: InputMaybe<Scalars['Boolean']['input']>;
  name: Scalars['String']['input'];
};

export type CreateMarketingEmailCampaignInput = {
  audience: MarketingCampaignAudience;
  bodyHtml: Scalars['String']['input'];
  manualCustomerIds?: InputMaybe<Array<Scalars['String']['input']>>;
  name: Scalars['String']['input'];
  previewText?: InputMaybe<Scalars['String']['input']>;
  segmentId?: InputMaybe<Scalars['String']['input']>;
  subject: Scalars['String']['input'];
  templateId?: InputMaybe<Scalars['String']['input']>;
};

export type CreateMarketingEmailSegmentInput = {
  filter: MarketingSegmentFilterInput;
  name: Scalars['String']['input'];
};

export type CreateMarketingEmailTemplateInput = {
  bodyHtml: Scalars['String']['input'];
  name: Scalars['String']['input'];
  previewText?: InputMaybe<Scalars['String']['input']>;
  subjectTemplate: Scalars['String']['input'];
};

export type CreateOrderInput = {
  cartItemIds?: InputMaybe<Array<Scalars['String']['input']>>;
  guestEmail?: InputMaybe<Scalars['String']['input']>;
  guestName?: InputMaybe<Scalars['String']['input']>;
  guestPhone?: InputMaybe<Scalars['String']['input']>;
  items: Array<OrderItemInput>;
  notes?: InputMaybe<Scalars['String']['input']>;
  paymentMethod: Scalars['String']['input'];
  platformPromotionCode?: InputMaybe<Scalars['String']['input']>;
  platformPromotionCodes?: InputMaybe<Array<Scalars['String']['input']>>;
  promotionCode?: InputMaybe<Scalars['String']['input']>;
  savedAddressId?: InputMaybe<Scalars['String']['input']>;
  sessionId?: InputMaybe<Scalars['String']['input']>;
  shippingAddress?: InputMaybe<ShippingAddressInput>;
  storePromotionCodes?: InputMaybe<Array<Scalars['String']['input']>>;
  storeShipping?: InputMaybe<Array<StoreShippingSelectionInput>>;
};

export type CreatePaymentInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  cardSecurityCodeCipher?: InputMaybe<Scalars['String']['input']>;
  cardToken?: InputMaybe<Scalars['String']['input']>;
  currency?: Scalars['String']['input'];
  guestPayToken?: InputMaybe<Scalars['String']['input']>;
  orderId: Scalars['String']['input'];
  paymentMethod: Scalars['String']['input'];
  platformType?: InputMaybe<Scalars['String']['input']>;
  saveCard?: InputMaybe<SaveCardOnPaymentInput>;
  savedPaymentMethodId?: InputMaybe<Scalars['String']['input']>;
};

export type CreatePayoutInput = {
  amount: Scalars['Float']['input'];
  storeId: Scalars['String']['input'];
};

export type CreatePetTypeInput = {
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
};

export type CreatePlatformAdInput = {
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  imageUrl: Scalars['String']['input'];
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  linkUrl?: InputMaybe<Scalars['String']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  title: Scalars['String']['input'];
};

export type CreatePlatformBannerInput = {
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  imageUrl: Scalars['String']['input'];
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  linkUrl?: InputMaybe<Scalars['String']['input']>;
  mobileImageUrl?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  title: Scalars['String']['input'];
};

export type CreatePlatformSponsorInput = {
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  imageUrl: Scalars['String']['input'];
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  linkUrl?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type CreateProductInput = {
  basePrice: Scalars['Float']['input'];
  brandId?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  categoryId?: InputMaybe<Scalars['String']['input']>;
  compareAtPrice?: InputMaybe<Scalars['Float']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  expiryDate?: InputMaybe<Scalars['String']['input']>;
  listingKind?: InputMaybe<ProductListingKind>;
  name: Scalars['String']['input'];
  petTypeId?: InputMaybe<Scalars['String']['input']>;
  tagIds?: InputMaybe<Array<Scalars['String']['input']>>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  warning?: InputMaybe<Scalars['String']['input']>;
};

export type CreateProductVariantInput = {
  /** JSON object of variant attributes (e.g. {"size":"M","color":"Red"}) */
  attributes?: InputMaybe<Scalars['String']['input']>;
  barcode?: InputMaybe<Scalars['String']['input']>;
  compareAtPrice?: InputMaybe<Scalars['Float']['input']>;
  name: Scalars['String']['input'];
  priceModifier?: InputMaybe<Scalars['Float']['input']>;
  sku: Scalars['String']['input'];
  stockQuantity: Scalars['Int']['input'];
};

export type CreatePromotionInput = {
  autoApply?: InputMaybe<Scalars['Boolean']['input']>;
  code: Scalars['String']['input'];
  conditions?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  discountValue: Scalars['Float']['input'];
  expiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  maxDiscountAmount?: InputMaybe<Scalars['Float']['input']>;
  minPurchaseAmount?: InputMaybe<Scalars['Float']['input']>;
  name: Scalars['String']['input'];
  priority?: InputMaybe<Scalars['Int']['input']>;
  showInPromotionList?: InputMaybe<Scalars['Boolean']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
  type: Scalars['String']['input'];
  usageLimit?: InputMaybe<Scalars['Int']['input']>;
  usagePerCustomer?: InputMaybe<Scalars['Int']['input']>;
};

export type CreateReviewInput = {
  comment?: InputMaybe<Scalars['String']['input']>;
  imageUrls?: InputMaybe<Array<Scalars['String']['input']>>;
  orderId: Scalars['String']['input'];
  productId: Scalars['String']['input'];
  rating: Scalars['Int']['input'];
};

export type CreateReviewReplyInput = {
  body: Scalars['String']['input'];
  reviewId: Scalars['String']['input'];
};

export type CreateSaleCampaignInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  expiresAt?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  items: Array<SaleCampaignItemInput>;
  name: Scalars['String']['input'];
  priority?: InputMaybe<Scalars['Int']['input']>;
  startsAt?: InputMaybe<Scalars['String']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type CreateSearchKeywordRuleInput = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  keyword: Scalars['String']['input'];
  matchTerms: Array<Scalars['String']['input']>;
};

export type CreateSearchSynonymInput = {
  expansion: Scalars['String']['input'];
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  terms: Array<Scalars['String']['input']>;
};

export type CreateShippingOptionInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  name: Scalars['String']['input'];
  price: Scalars['Float']['input'];
  providerId?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
};

export type CreateShippingProviderInput = {
  name: Scalars['String']['input'];
};

export type CreateStoreApiKeyPayload = {
  __typename?: 'CreateStoreApiKeyPayload';
  apiKey: StoreApiKeyType;
  secret: Scalars['String']['output'];
};

export type CreateStoreAsAdminInput = {
  address?: InputMaybe<Scalars['String']['input']>;
  bannerUrl?: InputMaybe<Scalars['String']['input']>;
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  contactPhone?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  logoUrl?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  ownerUserId: Scalars['String']['input'];
};

export type CreateTagInput = {
  name: Scalars['String']['input'];
};

export type CustomerAuthPayload = {
  __typename?: 'CustomerAuthPayload';
  customer?: Maybe<CustomerProfile>;
  pendingDeletion?: Maybe<Scalars['Boolean']['output']>;
  reactivationToken?: Maybe<Scalars['String']['output']>;
  tokens?: Maybe<AuthTokens>;
};

export type CustomerExistsByPhoneInput = {
  phone: Scalars['String']['input'];
};

export type CustomerExistsByPhonePayload = {
  __typename?: 'CustomerExistsByPhonePayload';
  exists: Scalars['Boolean']['output'];
};

export enum CustomerOrderListFilter {
  All = 'ALL',
  Cancelled = 'CANCELLED',
  Delivered = 'DELIVERED',
  InProgress = 'IN_PROGRESS',
  PendingPayment = 'PENDING_PAYMENT',
}

export type CustomerProfile = {
  __typename?: 'CustomerProfile';
  dateOfBirth?: Maybe<Scalars['String']['output']>;
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  marketingEmailOptIn: Scalars['Boolean']['output'];
  phone: Scalars['String']['output'];
  profilePhotoUrl?: Maybe<Scalars['String']['output']>;
};

export type CustomerPurchaseSummaryType = {
  __typename?: 'CustomerPurchaseSummaryType';
  averageOrderValue?: Maybe<Scalars['Float']['output']>;
  cohortLabel: Scalars['String']['output'];
  cohortLabelTh: Scalars['String']['output'];
  daysSinceLastOrder?: Maybe<Scalars['Int']['output']>;
  lastOrderAt?: Maybe<Scalars['DateTime']['output']>;
  month: Scalars['Int']['output'];
  monthsSinceLastOrder?: Maybe<Scalars['Int']['output']>;
  purchasesInMonth: Scalars['Int']['output'];
  year: Scalars['Int']['output'];
};

export type CustomerReviewType = {
  __typename?: 'CustomerReviewType';
  comment?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  images: Array<ReviewImageType>;
  orderId?: Maybe<Scalars['String']['output']>;
  productId: Scalars['String']['output'];
  productImageUrl?: Maybe<Scalars['String']['output']>;
  productName: Scalars['String']['output'];
  productSlug?: Maybe<Scalars['String']['output']>;
  rating: Scalars['Int']['output'];
  status: Scalars['String']['output'];
  variantOptions?: Maybe<Scalars['String']['output']>;
};

export type CustomerReviewableItemType = {
  __typename?: 'CustomerReviewableItemType';
  deliveredAt: Scalars['DateTime']['output'];
  orderId: Scalars['String']['output'];
  orderItemId: Scalars['String']['output'];
  orderNumber: Scalars['String']['output'];
  productId: Scalars['String']['output'];
  productImageUrl?: Maybe<Scalars['String']['output']>;
  productName: Scalars['String']['output'];
  productSlug?: Maybe<Scalars['String']['output']>;
  reviewDeadline?: Maybe<Scalars['DateTime']['output']>;
};

export enum DashboardActivityKind {
  BankTransfer = 'BANK_TRANSFER',
  Order = 'ORDER',
  Payout = 'PAYOUT',
  Reactivation = 'REACTIVATION',
  Review = 'REVIEW',
  StoreRequest = 'STORE_REQUEST',
  StoreStatus = 'STORE_STATUS',
  Taxonomy = 'TAXONOMY',
}

export type DashboardActivityType = {
  __typename?: 'DashboardActivityType';
  entityId: Scalars['String']['output'];
  kind: DashboardActivityKind;
  storeId?: Maybe<Scalars['String']['output']>;
};

export type DeleteTaxonomyInput = {
  id: Scalars['String']['input'];
  replacementCategoryId?: InputMaybe<Scalars['String']['input']>;
};

export type DeleteTaxonomyResultType = {
  __typename?: 'DeleteTaxonomyResultType';
  deletedCategoryId?: Maybe<Scalars['String']['output']>;
  deletedId: Scalars['String']['output'];
  detachedProductCount: Scalars['Int']['output'];
  notifiedStoreCount: Scalars['Int']['output'];
  reassignedProductCount?: Maybe<Scalars['Int']['output']>;
  replacementCategoryId?: Maybe<Scalars['String']['output']>;
  success: Scalars['Boolean']['output'];
};

export type EmailContainerType = {
  __typename?: 'EmailContainerType';
  createdAt: Scalars['DateTime']['output'];
  htmlShell: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  isDefault: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
  warnings: Array<Scalars['String']['output']>;
};

export type EmailContentTemplateType = {
  __typename?: 'EmailContentTemplateType';
  allowedPlaceholders: Array<EmailPlaceholderInfoType>;
  bodyHtml: Scalars['String']['output'];
  container: EmailContainerType;
  containerId: Scalars['ID']['output'];
  createdAt: Scalars['DateTime']['output'];
  enabled: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  key: EmailTemplateKey;
  name: Scalars['String']['output'];
  subjectTemplate: Scalars['String']['output'];
  textTemplate: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
  warnings: Array<Scalars['String']['output']>;
};

export type EmailPlaceholderInfoType = {
  __typename?: 'EmailPlaceholderInfoType';
  name: Scalars['String']['output'];
  required: Scalars['Boolean']['output'];
  sample: Scalars['String']['output'];
  trustedHtml: Scalars['Boolean']['output'];
};

export type EmailPreviewResultType = {
  __typename?: 'EmailPreviewResultType';
  html: Scalars['String']['output'];
  missingPlaceholders: Array<Scalars['String']['output']>;
  subject: Scalars['String']['output'];
  text: Scalars['String']['output'];
  warnings: Array<Scalars['String']['output']>;
};

/** Route key for a transactional email content template */
export enum EmailTemplateKey {
  AdminInvite = 'ADMIN_INVITE',
  EmailVerification = 'EMAIL_VERIFICATION',
  OrderPaid = 'ORDER_PAID',
  OrderShipped = 'ORDER_SHIPPED',
  OrderStatusChanged = 'ORDER_STATUS_CHANGED',
  PasswordReset = 'PASSWORD_RESET',
  StoreMemberInvite = 'STORE_MEMBER_INVITE',
  VendorAccountSuspended = 'VENDOR_ACCOUNT_SUSPENDED',
  VendorInvite = 'VENDOR_INVITE',
}

export type FavoriteProductInput = {
  productId: Scalars['String']['input'];
};

export type FavoriteType = {
  __typename?: 'FavoriteType';
  id: Scalars['String']['output'];
  product?: Maybe<ProductType>;
  productId: Scalars['String']['output'];
};

export type HealthStatus = {
  __typename?: 'HealthStatus';
  api: Scalars['String']['output'];
  status: Scalars['String']['output'];
  timestamp: Scalars['String']['output'];
};

export type IamRoleType = {
  __typename?: 'IamRoleType';
  id: Scalars['String']['output'];
  isPreset: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  permissionIds: Array<Scalars['String']['output']>;
  presetKey?: Maybe<Scalars['String']['output']>;
};

export type InviteAdminInput = {
  adminRoleId?: InputMaybe<Scalars['String']['input']>;
  email: Scalars['String']['input'];
  role?: InputMaybe<Scalars['String']['input']>;
};

export type InviteStoreMemberInput = {
  email: Scalars['String']['input'];
  role?: InputMaybe<Scalars['String']['input']>;
  storeRoleId?: InputMaybe<Scalars['String']['input']>;
};

export type InviteVendorInput = {
  email: Scalars['String']['input'];
};

export type LoginPageImagesType = {
  __typename?: 'LoginPageImagesType';
  altText?: Maybe<Scalars['String']['output']>;
  desktopImageUrl?: Maybe<Scalars['String']['output']>;
  mobileImageUrl?: Maybe<Scalars['String']['output']>;
};

export type MarketingAudienceMemberType = {
  __typename?: 'MarketingAudienceMemberType';
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  phone: Scalars['String']['output'];
};

export type MarketingAudiencePreviewType = {
  __typename?: 'MarketingAudiencePreviewType';
  items: Array<MarketingAudienceMemberType>;
  total: Scalars['Int']['output'];
};

export enum MarketingAutomationKey {
  AbandonedCart = 'ABANDONED_CART',
  Welcome = 'WELCOME',
}

export enum MarketingCampaignAudience {
  AllSubscribers = 'ALL_SUBSCRIBERS',
  Manual = 'MANUAL',
  Segment = 'SEGMENT',
}

export type MarketingCampaignStatsType = {
  __typename?: 'MarketingCampaignStatsType';
  bounced: Scalars['Int']['output'];
  clicked: Scalars['Int']['output'];
  delivered: Scalars['Int']['output'];
  failed: Scalars['Int']['output'];
  opened: Scalars['Int']['output'];
  sent: Scalars['Int']['output'];
  skipped: Scalars['Int']['output'];
  unsubscribed: Scalars['Int']['output'];
};

export enum MarketingCampaignStatus {
  Cancelled = 'CANCELLED',
  Draft = 'DRAFT',
  Failed = 'FAILED',
  Scheduled = 'SCHEDULED',
  Sending = 'SENDING',
  Sent = 'SENT',
}

export enum MarketingDeliveryStatus {
  Bounced = 'BOUNCED',
  Clicked = 'CLICKED',
  Delivered = 'DELIVERED',
  Failed = 'FAILED',
  Opened = 'OPENED',
  Queued = 'QUEUED',
  Sent = 'SENT',
  Skipped = 'SKIPPED',
}

export type MarketingEmailAutomationType = {
  __typename?: 'MarketingEmailAutomationType';
  bodyHtml: Scalars['String']['output'];
  delayMinutes: Scalars['Int']['output'];
  enabled: Scalars['Boolean']['output'];
  key: MarketingAutomationKey;
  previewText?: Maybe<Scalars['String']['output']>;
  subject: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type MarketingEmailCampaignConnection = {
  __typename?: 'MarketingEmailCampaignConnection';
  items: Array<MarketingEmailCampaignType>;
  total: Scalars['Int']['output'];
};

export type MarketingEmailCampaignType = {
  __typename?: 'MarketingEmailCampaignType';
  audience: MarketingCampaignAudience;
  bodyHtml: Scalars['String']['output'];
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  createdAt: Scalars['DateTime']['output'];
  eligibleRecipientCount?: Maybe<Scalars['Int']['output']>;
  id: Scalars['String']['output'];
  manualCustomerIds: Array<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  previewText?: Maybe<Scalars['String']['output']>;
  scheduledAt?: Maybe<Scalars['DateTime']['output']>;
  segmentId?: Maybe<Scalars['String']['output']>;
  startedAt?: Maybe<Scalars['DateTime']['output']>;
  status: MarketingCampaignStatus;
  subject: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type MarketingEmailDeliveryConnection = {
  __typename?: 'MarketingEmailDeliveryConnection';
  items: Array<MarketingEmailDeliveryType>;
  total: Scalars['Int']['output'];
};

export type MarketingEmailDeliveryType = {
  __typename?: 'MarketingEmailDeliveryType';
  clickedAt?: Maybe<Scalars['DateTime']['output']>;
  customerId: Scalars['String']['output'];
  email: Scalars['String']['output'];
  failReason?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  openedAt?: Maybe<Scalars['DateTime']['output']>;
  sentAt?: Maybe<Scalars['DateTime']['output']>;
  skipReason?: Maybe<Scalars['String']['output']>;
  status: MarketingDeliveryStatus;
};

export type MarketingEmailOverviewType = {
  __typename?: 'MarketingEmailOverviewType';
  campaignDraftCount: Scalars['Int']['output'];
  campaignFailedCount: Scalars['Int']['output'];
  campaignSendingCount: Scalars['Int']['output'];
  campaignSentCount: Scalars['Int']['output'];
  campaignTotal: Scalars['Int']['output'];
  deliveryTotals: MarketingCampaignStatsType;
  recentCampaigns: Array<MarketingEmailRecentCampaignType>;
  segmentCount: Scalars['Int']['output'];
  templateCount: Scalars['Int']['output'];
};

export type MarketingEmailRecentCampaignType = {
  __typename?: 'MarketingEmailRecentCampaignType';
  completedAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  stats: MarketingCampaignStatsType;
  status: MarketingCampaignStatus;
};

export type MarketingEmailSegmentType = {
  __typename?: 'MarketingEmailSegmentType';
  createdAt: Scalars['DateTime']['output'];
  customerIds?: Maybe<Array<Scalars['String']['output']>>;
  hasPaidOrder?: Maybe<Scalars['Boolean']['output']>;
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  neverOrdered?: Maybe<Scalars['Boolean']['output']>;
  registeredWithinDays?: Maybe<Scalars['Int']['output']>;
  updatedAt: Scalars['DateTime']['output'];
};

export type MarketingEmailTemplateType = {
  __typename?: 'MarketingEmailTemplateType';
  bodyHtml: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  previewText?: Maybe<Scalars['String']['output']>;
  subjectTemplate: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type MarketingSegmentFilterInput = {
  customerIds?: InputMaybe<Array<Scalars['String']['input']>>;
  hasPaidOrder?: InputMaybe<Scalars['Boolean']['input']>;
  neverOrdered?: InputMaybe<Scalars['Boolean']['input']>;
  registeredWithinDays?: InputMaybe<Scalars['Int']['input']>;
};

export type MeResult = {
  __typename?: 'MeResult';
  customer?: Maybe<CustomerProfile>;
  user?: Maybe<UserProfile>;
};

export type MessagePayload = {
  __typename?: 'MessagePayload';
  message: Scalars['String']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  acceptAdminInvitation: VendorAuthPayload;
  acceptAdminInvitationAsExistingUser: VendorAuthPayload;
  acceptStoreInvitation: StoreMemberType;
  acceptStoreMemberInvitation: VendorAuthPayload;
  acceptVendorInvitation: VendorAuthPayload;
  acceptVendorInvitationAsExistingUser: VendorAuthPayload;
  acknowledgeVendorOrder: OrderType;
  addFavorite: FavoriteType;
  addPaymentMethod: SavedPaymentMethodType;
  addProductImage: ProductImageType;
  addToCart: CartType;
  adminCreateStoreShippingOption: StoreShippingOptionType;
  adminDeleteStoreShippingOption: Scalars['Boolean']['output'];
  adminLogin: VendorAuthPayload;
  adminMarkOrderPaidManual: OrderType;
  adminResendVendorEmailVerification: MessagePayload;
  adminTriggerVendorPasswordReset: MessagePayload;
  adminUpdateStoreShippingOption: StoreShippingOptionType;
  adminVerifyVendorEmail: MessagePayload;
  approveBrand: BrandType;
  approveCategory: CategoryType;
  approvePetType: PetTypeType;
  approveReview: ReviewType;
  approveReviews: BatchApproveReviewsResultType;
  approveStore: StoreType;
  approveStoreReactivationRequest: StoreReactivationRequestType;
  approveStoreRequest: StoreRequestType;
  approveTag: TagType;
  cancelPayoutRequest: PayoutType;
  cancelVendorOrder: OrderType;
  changeCustomerPhone: CustomerAuthPayload;
  changePassword: MessagePayload;
  clearLoginPageDesktopImage: LoginPageImagesType;
  clearLoginPageMobileImage: LoginPageImagesType;
  confirmBankTransferPaid: OrderType;
  confirmGuestOrderDelivered: OrderType;
  confirmOrderDelivered: OrderType;
  createAddress: SavedAddressType;
  createAdminRole: IamRoleType;
  createBlogPost: BlogPostType;
  createBrand: BrandType;
  createCategory: CategoryType;
  createCustomerAddressAsAdmin: SavedAddressType;
  createEmailContainer: EmailContainerType;
  createMarketingCampaignFromTemplate: MarketingEmailCampaignType;
  createMarketingEmailCampaign: MarketingEmailCampaignType;
  createMarketingEmailSegment: MarketingEmailSegmentType;
  createMarketingEmailTemplate: MarketingEmailTemplateType;
  createOrder: OrderType;
  createPayment: PaymentType;
  createPayout: PayoutType;
  createPetType: PetTypeType;
  createPlatformAd: PlatformAdType;
  createPlatformBanner: PlatformBannerType;
  createPlatformSponsor: PlatformSponsorType;
  createProduct: ProductType;
  createProductVariant: ProductVariantType;
  createPromotion: PromotionType;
  createReview: ReviewType;
  createReviewReply: ReviewReplyType;
  createSaleCampaign: SaleCampaignType;
  createSearchKeywordRule: SearchKeywordRuleType;
  createSearchSynonym: SearchSynonymType;
  createShippingOption: StoreShippingOptionType;
  createShippingProvider: ShippingProviderType;
  createStoreApiKey: CreateStoreApiKeyPayload;
  createStoreAsAdmin: AdminStoreType;
  createStoreRole: IamRoleType;
  createTag: TagType;
  declineStoreInvitation: Scalars['Boolean']['output'];
  deleteAddress: Scalars['Boolean']['output'];
  deleteAdminRole: Scalars['Boolean']['output'];
  deleteBlogPost: Scalars['Boolean']['output'];
  deleteBrand: DeleteTaxonomyResultType;
  deleteCategory: DeleteTaxonomyResultType;
  deleteCustomerAddressAsAdmin: Scalars['Boolean']['output'];
  deleteMarketingEmailCampaign: Scalars['Boolean']['output'];
  deleteMarketingEmailSegment: Scalars['Boolean']['output'];
  deleteMarketingEmailTemplate: Scalars['Boolean']['output'];
  deletePaymentMethod: Scalars['Boolean']['output'];
  deletePetType: DeleteTaxonomyResultType;
  deletePlatformAd: Scalars['Boolean']['output'];
  deletePlatformBanner: Scalars['Boolean']['output'];
  deletePlatformSponsor: Scalars['Boolean']['output'];
  deleteProduct: Scalars['Boolean']['output'];
  deleteProductImage: Scalars['Boolean']['output'];
  deleteProductVariant: Scalars['Boolean']['output'];
  deletePromotion: Scalars['Boolean']['output'];
  deleteSaleCampaign: Scalars['Boolean']['output'];
  deleteSearchKeywordRule: Scalars['Boolean']['output'];
  deleteSearchSynonym: Scalars['Boolean']['output'];
  deleteShippingOption: Scalars['Boolean']['output'];
  deleteShippingProvider: Scalars['Boolean']['output'];
  deleteStoreRole: Scalars['Boolean']['output'];
  deleteTag: DeleteTaxonomyResultType;
  inviteAdmin: AdminInvitationType;
  inviteStoreMember: StoreMemberInvitationType;
  inviteVendor: VendorInvitationType;
  markAllNotificationsRead: Scalars['Boolean']['output'];
  markNotificationRead: Scalars['Boolean']['output'];
  markVendorOrderPaid: OrderType;
  mergeCart: CartType;
  previewEmailContentTemplate: EmailPreviewResultType;
  previewStackedPromotions: PreviewStackedPromotionsResult;
  publishProduct: ProductType;
  publishProducts: BatchPublishProductsResultType;
  reactivateAccount: CustomerAuthPayload;
  reapplySearchKeywords: ReapplySearchKeywordsResultType;
  recordSearchKeywordSignal: RecordSearchKeywordSignalResultType;
  refreshToken: AuthTokens;
  registerStore: VendorAuthPayload;
  registerVendor: VendorAuthPayload;
  rejectBrand: BrandType;
  rejectCategory: CategoryType;
  rejectManualPayout: PayoutType;
  rejectPetType: PetTypeType;
  rejectReview: ReviewType;
  rejectStore: StoreType;
  rejectStoreBankAccount: AdminStoreType;
  rejectStoreReactivationRequest: StoreReactivationRequestType;
  rejectStoreRequest: StoreRequestType;
  rejectTag: TagType;
  removeAdminMember: Scalars['Boolean']['output'];
  removeCartItem: CartType;
  removeFavorite: Scalars['Boolean']['output'];
  removeStoreMember: Scalars['Boolean']['output'];
  reorderPlatformBanners: Array<PlatformBannerType>;
  reorderPlatformSponsors: Array<PlatformSponsorType>;
  reorderProductImages: Array<ProductImageType>;
  requestAccountDeletion: Scalars['Boolean']['output'];
  requestManualPayout: PayoutType;
  requestPasswordReset: MessagePayload;
  requestPayout: PayoutType;
  resendEmailVerification: MessagePayload;
  resetAdminRolePreset: IamRoleType;
  resetPassword: MessagePayload;
  resetSearchAnalytics: Scalars['Boolean']['output'];
  resetStoreRolePreset: IamRoleType;
  revokeAdminInvitation: AdminInvitationType;
  revokeStoreApiKey: Scalars['Boolean']['output'];
  revokeStoreInvitation: StoreMemberInvitationType;
  sendCustomerOtp: SendCustomerOtpPayload;
  sendMarketingEmailCampaign: MarketingEmailCampaignType;
  sendTestEmailContentTemplate: Scalars['Boolean']['output'];
  setAdminActive: AdminTeamMemberType;
  setCategoryImage: CategoryType;
  setCustomerActive: AdminCustomerType;
  setCustomerDefaultAddressAsAdmin: SavedAddressType;
  setDefaultAddress: SavedAddressType;
  setDefaultEmailContainer: EmailContainerType;
  setDefaultPaymentMethod: SavedPaymentMethodType;
  setPetTypeImage: PetTypeType;
  setProductThumbnail: ProductImageType;
  settleManualPayout: PayoutType;
  shipVendorOrder: OrderType;
  submitStoreReactivationRequest: StoreReactivationRequestType;
  submitStoreRequest: StoreRequestType;
  switchPortal: VendorAuthPayload;
  switchStore: VendorAuthPayload;
  syncProductVariants: Array<ProductVariantType>;
  togglePromotion: PromotionType;
  toggleSaleCampaign: SaleCampaignType;
  triggerPayout: PayoutType;
  unsubscribeMarketingEmail: Scalars['Boolean']['output'];
  updateAddress: SavedAddressType;
  updateAdminRole: IamRoleType;
  updateBankTransferDetails: BankTransferSettingsType;
  updateBlogPost: BlogPostType;
  updateBrand: BrandType;
  updateCartItem: CartType;
  updateCategory: CategoryType;
  updateCustomerAddressAsAdmin: SavedAddressType;
  updateCustomerAsAdmin: AdminCustomerType;
  updateEmailContainer: EmailContainerType;
  updateEmailContentTemplate: EmailContentTemplateType;
  updateLoginPageImages: LoginPageImagesType;
  updateMarketingEmailAutomation: MarketingEmailAutomationType;
  updateMarketingEmailCampaign: MarketingEmailCampaignType;
  updateMarketingEmailSegment: MarketingEmailSegmentType;
  updateMarketingEmailTemplate: MarketingEmailTemplateType;
  updateOrderShippingAddressAsAdmin: OrderType;
  updateOrderStatus: OrderType;
  updatePetType: PetTypeType;
  updatePlatformAd: PlatformAdType;
  updatePlatformBanner: PlatformBannerType;
  updatePlatformSponsor: PlatformSponsorType;
  updateProduct: ProductType;
  updateProductImage: ProductImageType;
  updateProductSearchKeywords: ProductSearchKeywordsType;
  updateProductVariant: ProductVariantType;
  updateProfile: CustomerProfile;
  updatePromotion: PromotionType;
  updateReviewReply: ReviewReplyType;
  updateSaleCampaign: SaleCampaignType;
  updateSearchKeywordRule: SearchKeywordRuleType;
  updateSearchRankingWeights: SearchRankingWeightsType;
  updateSearchSynonym: SearchSynonymType;
  updateShippingOption: StoreShippingOptionType;
  updateShippingProvider: ShippingProviderType;
  updateStore: MyStoreType;
  updateStoreAsAdmin: AdminStoreType;
  updateStoreMemberRole: StoreMemberType;
  updateStorePayout: MyStoreType;
  updateStoreRole: IamRoleType;
  updateStorefrontMaintenance: StorefrontMaintenanceType;
  updateTag: TagType;
  updateUserProfile: UserProfile;
  updateVendorAsAdmin: AdminVendorType;
  uploadImage: UploadResultType;
  vendorLogin: VendorAuthPayload;
  verifyCustomerOtp: CustomerAuthPayload;
  verifyCustomerPhoneAsAdmin: AdminCustomerType;
  verifyEmail: MessagePayload;
  verifyStoreBankAccount: AdminStoreType;
};

export type MutationAcceptAdminInvitationArgs = {
  input: AcceptAdminInvitationInput;
};

export type MutationAcceptAdminInvitationAsExistingUserArgs = {
  token: Scalars['String']['input'];
};

export type MutationAcceptStoreInvitationArgs = {
  token: Scalars['String']['input'];
};

export type MutationAcceptStoreMemberInvitationArgs = {
  input: AcceptStoreMemberInvitationInput;
};

export type MutationAcceptVendorInvitationArgs = {
  input: AcceptVendorInvitationInput;
};

export type MutationAcceptVendorInvitationAsExistingUserArgs = {
  token: Scalars['String']['input'];
};

export type MutationAcknowledgeVendorOrderArgs = {
  orderId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationAddFavoriteArgs = {
  input: FavoriteProductInput;
};

export type MutationAddPaymentMethodArgs = {
  input: AddPaymentMethodInput;
};

export type MutationAddProductImageArgs = {
  input: AddProductImageInput;
  productId: Scalars['String']['input'];
};

export type MutationAddToCartArgs = {
  input: AddToCartInput;
};

export type MutationAdminCreateStoreShippingOptionArgs = {
  input: CreateShippingOptionInput;
  storeId: Scalars['String']['input'];
};

export type MutationAdminDeleteStoreShippingOptionArgs = {
  id: Scalars['String']['input'];
};

export type MutationAdminLoginArgs = {
  input: VendorLoginInput;
};

export type MutationAdminMarkOrderPaidManualArgs = {
  input: AdminMarkOrderPaidManualInput;
};

export type MutationAdminResendVendorEmailVerificationArgs = {
  vendorId: Scalars['String']['input'];
};

export type MutationAdminTriggerVendorPasswordResetArgs = {
  vendorId: Scalars['String']['input'];
};

export type MutationAdminUpdateStoreShippingOptionArgs = {
  id: Scalars['String']['input'];
  input: UpdateShippingOptionInput;
};

export type MutationAdminVerifyVendorEmailArgs = {
  vendorId: Scalars['String']['input'];
};

export type MutationApproveBrandArgs = {
  id: Scalars['String']['input'];
};

export type MutationApproveCategoryArgs = {
  id: Scalars['String']['input'];
};

export type MutationApprovePetTypeArgs = {
  id: Scalars['String']['input'];
};

export type MutationApproveReviewArgs = {
  id: Scalars['String']['input'];
};

export type MutationApproveReviewsArgs = {
  ids: Array<Scalars['String']['input']>;
};

export type MutationApproveStoreArgs = {
  input: ApproveStoreInput;
};

export type MutationApproveStoreReactivationRequestArgs = {
  id: Scalars['String']['input'];
};

export type MutationApproveStoreRequestArgs = {
  id: Scalars['String']['input'];
};

export type MutationApproveTagArgs = {
  id: Scalars['String']['input'];
};

export type MutationCancelVendorOrderArgs = {
  orderId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationChangeCustomerPhoneArgs = {
  input: ChangeCustomerPhoneInput;
};

export type MutationChangePasswordArgs = {
  input: ChangePasswordInput;
};

export type MutationConfirmBankTransferPaidArgs = {
  note?: InputMaybe<Scalars['String']['input']>;
  orderId: Scalars['String']['input'];
};

export type MutationConfirmGuestOrderDeliveredArgs = {
  input: ConfirmOrderDeliveredInput;
};

export type MutationConfirmOrderDeliveredArgs = {
  input: ConfirmOrderDeliveredInput;
};

export type MutationCreateAddressArgs = {
  input: CreateAddressInput;
};

export type MutationCreateAdminRoleArgs = {
  input: UpsertIamRoleInput;
};

export type MutationCreateBlogPostArgs = {
  input: CreateBlogPostInput;
};

export type MutationCreateBrandArgs = {
  input: CreateBrandInput;
};

export type MutationCreateCategoryArgs = {
  input: CreateCategoryInput;
};

export type MutationCreateCustomerAddressAsAdminArgs = {
  customerId: Scalars['String']['input'];
  input: CreateAddressInput;
};

export type MutationCreateEmailContainerArgs = {
  input: CreateEmailContainerInput;
};

export type MutationCreateMarketingCampaignFromTemplateArgs = {
  templateId: Scalars['String']['input'];
};

export type MutationCreateMarketingEmailCampaignArgs = {
  input: CreateMarketingEmailCampaignInput;
};

export type MutationCreateMarketingEmailSegmentArgs = {
  input: CreateMarketingEmailSegmentInput;
};

export type MutationCreateMarketingEmailTemplateArgs = {
  input: CreateMarketingEmailTemplateInput;
};

export type MutationCreateOrderArgs = {
  input: CreateOrderInput;
};

export type MutationCreatePaymentArgs = {
  input: CreatePaymentInput;
};

export type MutationCreatePayoutArgs = {
  input: CreatePayoutInput;
};

export type MutationCreatePetTypeArgs = {
  input: CreatePetTypeInput;
};

export type MutationCreatePlatformAdArgs = {
  input: CreatePlatformAdInput;
};

export type MutationCreatePlatformBannerArgs = {
  input: CreatePlatformBannerInput;
};

export type MutationCreatePlatformSponsorArgs = {
  input: CreatePlatformSponsorInput;
};

export type MutationCreateProductArgs = {
  input: CreateProductInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationCreateProductVariantArgs = {
  input: CreateProductVariantInput;
  productId: Scalars['String']['input'];
};

export type MutationCreatePromotionArgs = {
  input: CreatePromotionInput;
};

export type MutationCreateReviewArgs = {
  input: CreateReviewInput;
};

export type MutationCreateReviewReplyArgs = {
  input: CreateReviewReplyInput;
};

export type MutationCreateSaleCampaignArgs = {
  input: CreateSaleCampaignInput;
};

export type MutationCreateSearchKeywordRuleArgs = {
  input: CreateSearchKeywordRuleInput;
};

export type MutationCreateSearchSynonymArgs = {
  input: CreateSearchSynonymInput;
};

export type MutationCreateShippingOptionArgs = {
  input: CreateShippingOptionInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationCreateShippingProviderArgs = {
  input: CreateShippingProviderInput;
};

export type MutationCreateStoreApiKeyArgs = {
  name: Scalars['String']['input'];
  storeId: Scalars['String']['input'];
};

export type MutationCreateStoreAsAdminArgs = {
  input: CreateStoreAsAdminInput;
};

export type MutationCreateStoreRoleArgs = {
  input: UpsertIamRoleInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationCreateTagArgs = {
  input: CreateTagInput;
};

export type MutationDeclineStoreInvitationArgs = {
  token: Scalars['String']['input'];
};

export type MutationDeleteAddressArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteAdminRoleArgs = {
  roleId: Scalars['String']['input'];
};

export type MutationDeleteBlogPostArgs = {
  id: Scalars['ID']['input'];
};

export type MutationDeleteBrandArgs = {
  input: DeleteTaxonomyInput;
};

export type MutationDeleteCategoryArgs = {
  input: DeleteTaxonomyInput;
};

export type MutationDeleteCustomerAddressAsAdminArgs = {
  customerId: Scalars['String']['input'];
  id: Scalars['String']['input'];
};

export type MutationDeleteMarketingEmailCampaignArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteMarketingEmailSegmentArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteMarketingEmailTemplateArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeletePaymentMethodArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeletePetTypeArgs = {
  input: DeleteTaxonomyInput;
};

export type MutationDeletePlatformAdArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeletePlatformBannerArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeletePlatformSponsorArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteProductArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteProductImageArgs = {
  imageId: Scalars['String']['input'];
};

export type MutationDeleteProductVariantArgs = {
  variantId: Scalars['String']['input'];
};

export type MutationDeletePromotionArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteSaleCampaignArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteSearchKeywordRuleArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteSearchSynonymArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteShippingOptionArgs = {
  id: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationDeleteShippingProviderArgs = {
  id: Scalars['String']['input'];
};

export type MutationDeleteStoreRoleArgs = {
  roleId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationDeleteTagArgs = {
  id: Scalars['String']['input'];
};

export type MutationInviteAdminArgs = {
  input: InviteAdminInput;
};

export type MutationInviteStoreMemberArgs = {
  input: InviteStoreMemberInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationInviteVendorArgs = {
  input: InviteVendorInput;
};

export type MutationMarkNotificationReadArgs = {
  id: Scalars['String']['input'];
};

export type MutationMarkVendorOrderPaidArgs = {
  orderId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationMergeCartArgs = {
  sessionId: Scalars['String']['input'];
};

export type MutationPreviewEmailContentTemplateArgs = {
  input: PreviewEmailContentTemplateInput;
};

export type MutationPreviewStackedPromotionsArgs = {
  input: PreviewStackedPromotionsInput;
};

export type MutationPublishProductArgs = {
  id: Scalars['String']['input'];
};

export type MutationPublishProductsArgs = {
  ids: Array<Scalars['String']['input']>;
};

export type MutationReactivateAccountArgs = {
  input: ReactivateAccountInput;
};

export type MutationRecordSearchKeywordSignalArgs = {
  input: RecordSearchKeywordSignalInput;
};

export type MutationRefreshTokenArgs = {
  input: RefreshTokenInput;
};

export type MutationRegisterStoreArgs = {
  input: RegisterStoreInput;
};

export type MutationRegisterVendorArgs = {
  input: RegisterVendorInput;
};

export type MutationRejectBrandArgs = {
  id: Scalars['String']['input'];
};

export type MutationRejectCategoryArgs = {
  id: Scalars['String']['input'];
};

export type MutationRejectManualPayoutArgs = {
  input: RejectManualPayoutInput;
};

export type MutationRejectPetTypeArgs = {
  id: Scalars['String']['input'];
};

export type MutationRejectReviewArgs = {
  id: Scalars['String']['input'];
};

export type MutationRejectStoreArgs = {
  input: RejectStoreInput;
};

export type MutationRejectStoreBankAccountArgs = {
  reason: Scalars['String']['input'];
  storeId: Scalars['String']['input'];
};

export type MutationRejectStoreReactivationRequestArgs = {
  input: RejectStoreReactivationRequestInput;
};

export type MutationRejectStoreRequestArgs = {
  input: RejectStoreRequestInput;
};

export type MutationRejectTagArgs = {
  id: Scalars['String']['input'];
};

export type MutationRemoveAdminMemberArgs = {
  userId: Scalars['String']['input'];
};

export type MutationRemoveCartItemArgs = {
  input: RemoveCartItemInput;
};

export type MutationRemoveFavoriteArgs = {
  input: FavoriteProductInput;
};

export type MutationRemoveStoreMemberArgs = {
  memberId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationReorderPlatformBannersArgs = {
  ids: Array<Scalars['ID']['input']>;
};

export type MutationReorderPlatformSponsorsArgs = {
  ids: Array<Scalars['ID']['input']>;
};

export type MutationReorderProductImagesArgs = {
  imageIds: Array<Scalars['ID']['input']>;
  productId: Scalars['String']['input'];
};

export type MutationRequestPasswordResetArgs = {
  input: RequestPasswordResetInput;
};

export type MutationResetAdminRolePresetArgs = {
  roleId: Scalars['String']['input'];
};

export type MutationResetPasswordArgs = {
  input: ResetPasswordInput;
};

export type MutationResetStoreRolePresetArgs = {
  roleId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationRevokeAdminInvitationArgs = {
  invitationId: Scalars['String']['input'];
};

export type MutationRevokeStoreApiKeyArgs = {
  id: Scalars['String']['input'];
  storeId: Scalars['String']['input'];
};

export type MutationRevokeStoreInvitationArgs = {
  invitationId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationSendCustomerOtpArgs = {
  input: SendCustomerOtpInput;
};

export type MutationSendMarketingEmailCampaignArgs = {
  id: Scalars['String']['input'];
};

export type MutationSendTestEmailContentTemplateArgs = {
  input: SendTestEmailContentTemplateInput;
};

export type MutationSetAdminActiveArgs = {
  isActive: Scalars['Boolean']['input'];
  userId: Scalars['String']['input'];
};

export type MutationSetCategoryImageArgs = {
  input: SetCategoryImageInput;
};

export type MutationSetCustomerActiveArgs = {
  id: Scalars['String']['input'];
  isActive: Scalars['Boolean']['input'];
};

export type MutationSetCustomerDefaultAddressAsAdminArgs = {
  customerId: Scalars['String']['input'];
  id: Scalars['String']['input'];
};

export type MutationSetDefaultAddressArgs = {
  id: Scalars['String']['input'];
};

export type MutationSetDefaultEmailContainerArgs = {
  id: Scalars['ID']['input'];
};

export type MutationSetDefaultPaymentMethodArgs = {
  id: Scalars['String']['input'];
};

export type MutationSetPetTypeImageArgs = {
  input: SetPetTypeImageInput;
};

export type MutationSetProductThumbnailArgs = {
  imageId: Scalars['String']['input'];
  productId: Scalars['String']['input'];
};

export type MutationSettleManualPayoutArgs = {
  input: SettleManualPayoutInput;
};

export type MutationShipVendorOrderArgs = {
  input: ShipVendorOrderInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationSubmitStoreReactivationRequestArgs = {
  input: SubmitStoreReactivationRequestInput;
};

export type MutationSubmitStoreRequestArgs = {
  input: SubmitStoreRequestInput;
};

export type MutationSwitchPortalArgs = {
  input: SwitchPortalInput;
};

export type MutationSwitchStoreArgs = {
  input: SwitchStoreInput;
};

export type MutationSyncProductVariantsArgs = {
  productId: Scalars['String']['input'];
  variants: Array<SyncProductVariantItemInput>;
};

export type MutationTogglePromotionArgs = {
  id: Scalars['String']['input'];
  isActive: Scalars['Boolean']['input'];
};

export type MutationToggleSaleCampaignArgs = {
  id: Scalars['String']['input'];
  isActive: Scalars['Boolean']['input'];
};

export type MutationTriggerPayoutArgs = {
  input: TriggerPayoutInput;
};

export type MutationUnsubscribeMarketingEmailArgs = {
  token: Scalars['String']['input'];
};

export type MutationUpdateAddressArgs = {
  id: Scalars['String']['input'];
  input: UpdateAddressInput;
};

export type MutationUpdateAdminRoleArgs = {
  input: UpsertIamRoleInput;
  roleId: Scalars['String']['input'];
};

export type MutationUpdateBankTransferDetailsArgs = {
  input: UpdateBankTransferDetailsInput;
};

export type MutationUpdateBlogPostArgs = {
  id: Scalars['ID']['input'];
  input: UpdateBlogPostInput;
};

export type MutationUpdateBrandArgs = {
  input: UpdateBrandInput;
};

export type MutationUpdateCartItemArgs = {
  input: UpdateCartItemInput;
};

export type MutationUpdateCategoryArgs = {
  input: UpdateCategoryInput;
};

export type MutationUpdateCustomerAddressAsAdminArgs = {
  customerId: Scalars['String']['input'];
  id: Scalars['String']['input'];
  input: UpdateAddressInput;
};

export type MutationUpdateCustomerAsAdminArgs = {
  input: UpdateCustomerAsAdminInput;
};

export type MutationUpdateEmailContainerArgs = {
  id: Scalars['ID']['input'];
  input: UpdateEmailContainerInput;
};

export type MutationUpdateEmailContentTemplateArgs = {
  id: Scalars['ID']['input'];
  input: UpdateEmailContentTemplateInput;
};

export type MutationUpdateLoginPageImagesArgs = {
  input: UpdateLoginPageImagesInput;
};

export type MutationUpdateMarketingEmailAutomationArgs = {
  input: UpdateMarketingEmailAutomationInput;
  key: MarketingAutomationKey;
};

export type MutationUpdateMarketingEmailCampaignArgs = {
  id: Scalars['String']['input'];
  input: UpdateMarketingEmailCampaignInput;
};

export type MutationUpdateMarketingEmailSegmentArgs = {
  id: Scalars['String']['input'];
  input: UpdateMarketingEmailSegmentInput;
};

export type MutationUpdateMarketingEmailTemplateArgs = {
  id: Scalars['String']['input'];
  input: UpdateMarketingEmailTemplateInput;
};

export type MutationUpdateOrderShippingAddressAsAdminArgs = {
  input: UpdateOrderShippingAddressAsAdminInput;
};

export type MutationUpdateOrderStatusArgs = {
  input: UpdateOrderStatusInput;
};

export type MutationUpdatePetTypeArgs = {
  input: UpdatePetTypeInput;
};

export type MutationUpdatePlatformAdArgs = {
  input: UpdatePlatformAdInput;
};

export type MutationUpdatePlatformBannerArgs = {
  input: UpdatePlatformBannerInput;
};

export type MutationUpdatePlatformSponsorArgs = {
  input: UpdatePlatformSponsorInput;
};

export type MutationUpdateProductArgs = {
  id: Scalars['String']['input'];
  input: UpdateProductInput;
};

export type MutationUpdateProductImageArgs = {
  imageId: Scalars['String']['input'];
  input: UpdateProductImageInput;
};

export type MutationUpdateProductSearchKeywordsArgs = {
  keywords: Array<Scalars['String']['input']>;
  productId: Scalars['String']['input'];
};

export type MutationUpdateProductVariantArgs = {
  input: UpdateProductVariantInput;
  variantId: Scalars['String']['input'];
};

export type MutationUpdateProfileArgs = {
  input: UpdateProfileInput;
};

export type MutationUpdatePromotionArgs = {
  id: Scalars['String']['input'];
  input: UpdatePromotionInput;
};

export type MutationUpdateReviewReplyArgs = {
  input: UpdateReviewReplyInput;
};

export type MutationUpdateSaleCampaignArgs = {
  id: Scalars['String']['input'];
  input: UpdateSaleCampaignInput;
};

export type MutationUpdateSearchKeywordRuleArgs = {
  id: Scalars['String']['input'];
  input: UpdateSearchKeywordRuleInput;
};

export type MutationUpdateSearchRankingWeightsArgs = {
  input: UpdateSearchRankingWeightsInput;
};

export type MutationUpdateSearchSynonymArgs = {
  id: Scalars['String']['input'];
  input: UpdateSearchSynonymInput;
};

export type MutationUpdateShippingOptionArgs = {
  id: Scalars['String']['input'];
  input: UpdateShippingOptionInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationUpdateShippingProviderArgs = {
  id: Scalars['String']['input'];
  input: UpdateShippingProviderInput;
};

export type MutationUpdateStoreArgs = {
  input: UpdateStoreSettingsInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationUpdateStoreAsAdminArgs = {
  input: UpdateStoreAsAdminInput;
};

export type MutationUpdateStoreMemberRoleArgs = {
  input: UpdateStoreMemberRoleInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationUpdateStorePayoutArgs = {
  input: UpdateStorePayoutInput;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationUpdateStoreRoleArgs = {
  input: UpsertIamRoleInput;
  roleId: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type MutationUpdateStorefrontMaintenanceArgs = {
  input: UpdateStorefrontMaintenanceInput;
};

export type MutationUpdateTagArgs = {
  input: UpdateTagInput;
};

export type MutationUpdateUserProfileArgs = {
  input: UpdateUserProfileInput;
};

export type MutationUpdateVendorAsAdminArgs = {
  input: UpdateVendorAsAdminInput;
};

export type MutationUploadImageArgs = {
  base64: Scalars['String']['input'];
  folder?: InputMaybe<Scalars['String']['input']>;
};

export type MutationVendorLoginArgs = {
  input: VendorLoginInput;
};

export type MutationVerifyCustomerOtpArgs = {
  input: VerifyCustomerOtpInput;
};

export type MutationVerifyCustomerPhoneAsAdminArgs = {
  id: Scalars['String']['input'];
};

export type MutationVerifyEmailArgs = {
  input: VerifyEmailInput;
};

export type MutationVerifyStoreBankAccountArgs = {
  storeId: Scalars['String']['input'];
};

export type MyPendingAdminInvitationType = {
  __typename?: 'MyPendingAdminInvitationType';
  email: Scalars['String']['output'];
  expiresAt: Scalars['String']['output'];
  id: Scalars['String']['output'];
  role: Scalars['String']['output'];
  token: Scalars['String']['output'];
};

export type MyPendingStoreInvitationType = {
  __typename?: 'MyPendingStoreInvitationType';
  expiresAt: Scalars['String']['output'];
  id: Scalars['String']['output'];
  role: Scalars['String']['output'];
  status: Scalars['String']['output'];
  storeId: Scalars['String']['output'];
  storeName: Scalars['String']['output'];
  token: Scalars['String']['output'];
};

export type MyPermissionsPayload = {
  __typename?: 'MyPermissionsPayload';
  isOwner: Scalars['Boolean']['output'];
  permissions: Array<Scalars['String']['output']>;
};

export type MyStoreType = {
  __typename?: 'MyStoreType';
  address?: Maybe<Scalars['String']['output']>;
  bankAccountName?: Maybe<Scalars['String']['output']>;
  bankAccountNumber?: Maybe<Scalars['String']['output']>;
  bankAccountRejectionReason?: Maybe<Scalars['String']['output']>;
  bankAccountVerificationStatus: Scalars['String']['output'];
  bankCode?: Maybe<Scalars['String']['output']>;
  bankName?: Maybe<Scalars['String']['output']>;
  bannerUrl?: Maybe<Scalars['String']['output']>;
  contactEmail?: Maybe<Scalars['String']['output']>;
  contactPhone?: Maybe<Scalars['String']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  logoUrl?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  omiseRecipientFailureMessage?: Maybe<Scalars['String']['output']>;
  omiseRecipientId?: Maybe<Scalars['String']['output']>;
  omiseRecipientStatus: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

export type NotificationType = {
  __typename?: 'NotificationType';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  isRead: Scalars['Boolean']['output'];
  message: Scalars['String']['output'];
  metadata?: Maybe<Scalars['String']['output']>;
  title?: Maybe<Scalars['String']['output']>;
  type: Scalars['String']['output'];
};

export enum OrderAuditActorType {
  Admin = 'admin',
  Customer = 'customer',
  System = 'system',
  Vendor = 'vendor',
}

export enum OrderAuditEventType {
  OrderAccepted = 'ORDER_ACCEPTED',
  OrderPlaced = 'ORDER_PLACED',
  PaymentApproved = 'PAYMENT_APPROVED',
  PaymentMethodChanged = 'PAYMENT_METHOD_CHANGED',
}

export type OrderAuditLogDetailsType = {
  __typename?: 'OrderAuditLogDetailsType';
  approvalMethod?: Maybe<Scalars['String']['output']>;
  newPaymentMethod?: Maybe<Scalars['String']['output']>;
  note?: Maybe<Scalars['String']['output']>;
  paymentMethod?: Maybe<Scalars['String']['output']>;
  previousPaymentMethod?: Maybe<Scalars['String']['output']>;
  storeId?: Maybe<Scalars['String']['output']>;
};

export type OrderAuditLogEntryType = {
  __typename?: 'OrderAuditLogEntryType';
  actorId?: Maybe<Scalars['String']['output']>;
  actorLabel?: Maybe<Scalars['String']['output']>;
  actorType: OrderAuditActorType;
  details: OrderAuditLogDetailsType;
  eventType: OrderAuditEventType;
  id: Scalars['ID']['output'];
  occurredAt: Scalars['DateTime']['output'];
  orderId: Scalars['ID']['output'];
  storeId?: Maybe<Scalars['String']['output']>;
};

export type OrderAuditLogType = {
  __typename?: 'OrderAuditLogType';
  entries: Array<OrderAuditLogEntryType>;
  orderId: Scalars['ID']['output'];
};

export type OrderConnection = {
  __typename?: 'OrderConnection';
  items: Array<OrderType>;
  pagination: PaginationMeta;
};

export type OrderItemInput = {
  price: Scalars['Float']['input'];
  productId: Scalars['String']['input'];
  quantity: Scalars['Int']['input'];
  variantId?: InputMaybe<Scalars['String']['input']>;
};

export type OrderItemType = {
  __typename?: 'OrderItemType';
  catalogUnitPrice?: Maybe<Scalars['Float']['output']>;
  fulfillmentProvider?: Maybe<Scalars['String']['output']>;
  fulfillmentStatus: Scalars['String']['output'];
  id: Scalars['String']['output'];
  productId?: Maybe<Scalars['String']['output']>;
  productImageUrl?: Maybe<Scalars['String']['output']>;
  productName: Scalars['String']['output'];
  quantity: Scalars['Int']['output'];
  saleCampaignId?: Maybe<Scalars['String']['output']>;
  saleDiscountPercent?: Maybe<Scalars['Float']['output']>;
  storeId: Scalars['String']['output'];
  subtotal: Scalars['Float']['output'];
  trackingNumber?: Maybe<Scalars['String']['output']>;
  trackingUrl?: Maybe<Scalars['String']['output']>;
  unitPrice: Scalars['Float']['output'];
  variantId: Scalars['String']['output'];
  /** JSON string of snapshot variant options from order create (e.g. {"ขนาด":"1kg"}) */
  variantOptions?: Maybe<Scalars['String']['output']>;
};

export type OrderPromotionApplicationType = {
  __typename?: 'OrderPromotionApplicationType';
  code: Scalars['String']['output'];
  discountAmount: Scalars['Float']['output'];
  name: Scalars['String']['output'];
  scope: Scalars['String']['output'];
  storeId?: Maybe<Scalars['String']['output']>;
};

export type OrderPromotionUsageType = {
  __typename?: 'OrderPromotionUsageType';
  code: Scalars['String']['output'];
  discountAmount: Scalars['Float']['output'];
  name: Scalars['String']['output'];
  promotionId: Scalars['String']['output'];
  scope: Scalars['String']['output'];
  storeId?: Maybe<Scalars['String']['output']>;
};

export type OrderShippingAddressType = {
  __typename?: 'OrderShippingAddressType';
  addressLine1: Scalars['String']['output'];
  addressLine2?: Maybe<Scalars['String']['output']>;
  amphoe: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  phone: Scalars['String']['output'];
  postalCode: Scalars['String']['output'];
  province: Scalars['String']['output'];
  tumbon?: Maybe<Scalars['String']['output']>;
};

export type OrderStoreShippingType = {
  __typename?: 'OrderStoreShippingType';
  optionName: Scalars['String']['output'];
  shippingFee: Scalars['Float']['output'];
  storeId: Scalars['String']['output'];
};

export type OrderTrackingItemType = {
  __typename?: 'OrderTrackingItemType';
  fulfillmentProvider?: Maybe<Scalars['String']['output']>;
  fulfillmentStatus: Scalars['String']['output'];
  productId?: Maybe<Scalars['String']['output']>;
  productImageUrl?: Maybe<Scalars['String']['output']>;
  productName: Scalars['String']['output'];
  quantity: Scalars['Int']['output'];
  storeId: Scalars['String']['output'];
  subtotal: Scalars['Float']['output'];
  trackingNumber?: Maybe<Scalars['String']['output']>;
  trackingUrl?: Maybe<Scalars['String']['output']>;
  unitPrice: Scalars['Float']['output'];
  /** JSON string of snapshot variant options from order create (e.g. {"ขนาด":"1kg"}) */
  variantOptions?: Maybe<Scalars['String']['output']>;
};

export type OrderTrackingStoreShippingType = {
  __typename?: 'OrderTrackingStoreShippingType';
  optionName: Scalars['String']['output'];
  shippingFee: Scalars['Float']['output'];
  storeId: Scalars['String']['output'];
};

export type OrderTrackingType = {
  __typename?: 'OrderTrackingType';
  createdAt: Scalars['DateTime']['output'];
  discountAmount: Scalars['Float']['output'];
  items: Array<OrderTrackingItemType>;
  orderNumber: Scalars['String']['output'];
  shippingFee: Scalars['Float']['output'];
  status: Scalars['String']['output'];
  storeShippings: Array<OrderTrackingStoreShippingType>;
  subtotal: Scalars['Float']['output'];
  total: Scalars['Float']['output'];
};

export type OrderType = {
  __typename?: 'OrderType';
  createdAt: Scalars['DateTime']['output'];
  discountAmount: Scalars['Float']['output'];
  guestEmail?: Maybe<Scalars['String']['output']>;
  guestName?: Maybe<Scalars['String']['output']>;
  guestPayToken?: Maybe<Scalars['String']['output']>;
  guestPhone?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  items: Array<OrderItemType>;
  orderNumber: Scalars['String']['output'];
  paymentMethod: Scalars['String']['output'];
  promotionApplications: Array<OrderPromotionApplicationType>;
  promotionUsages?: Maybe<Array<OrderPromotionUsageType>>;
  shippingAddress?: Maybe<OrderShippingAddressType>;
  shippingFee: Scalars['Float']['output'];
  status: Scalars['String']['output'];
  storeShippings: Array<OrderStoreShippingType>;
  subtotal: Scalars['Float']['output'];
  total: Scalars['Float']['output'];
  viewerStoreDiscountAmount?: Maybe<Scalars['Float']['output']>;
};

export type PaginationMeta = {
  __typename?: 'PaginationMeta';
  limit: Scalars['Int']['output'];
  page: Scalars['Int']['output'];
  total: Scalars['Int']['output'];
  totalPages: Scalars['Int']['output'];
};

export type PasswordResetTokenStatusType = {
  __typename?: 'PasswordResetTokenStatusType';
  status: Scalars['String']['output'];
  valid: Scalars['Boolean']['output'];
};

export type PaymentType = {
  __typename?: 'PaymentType';
  amount: Scalars['Float']['output'];
  authorizeUri?: Maybe<Scalars['String']['output']>;
  currency: Scalars['String']['output'];
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  failureCode?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  orderId: Scalars['String']['output'];
  orderNumber?: Maybe<Scalars['String']['output']>;
  orderStatus?: Maybe<Scalars['String']['output']>;
  paymentMethod: Scalars['String']['output'];
  qrCodeImage?: Maybe<Scalars['String']['output']>;
  qrCodeUrl?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
};

export type PayoutConnection = {
  __typename?: 'PayoutConnection';
  items: Array<PayoutType>;
  pagination: PaginationMeta;
};

export type PayoutSummaryType = {
  __typename?: 'PayoutSummaryType';
  availableBalance: Scalars['Float']['output'];
  canRequestPayout: Scalars['Boolean']['output'];
  commissionAmount: Scalars['Float']['output'];
  commissionRate: Scalars['Int']['output'];
  grossRevenue: Scalars['Float']['output'];
  minimumPayoutAmount: Scalars['Float']['output'];
  pendingPayoutAmount: Scalars['Float']['output'];
  productSold: Scalars['Float']['output'];
  shippingFees: Scalars['Float']['output'];
  storeId: Scalars['String']['output'];
  totalPaidOut: Scalars['Float']['output'];
};

export type PayoutType = {
  __typename?: 'PayoutType';
  amount: Scalars['Float']['output'];
  commissionAmount?: Maybe<Scalars['Float']['output']>;
  commissionRate?: Maybe<Scalars['Int']['output']>;
  createdAt: Scalars['DateTime']['output'];
  failureReason?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  netAmount: Scalars['Float']['output'];
  notes?: Maybe<Scalars['String']['output']>;
  processedAt?: Maybe<Scalars['DateTime']['output']>;
  productSold?: Maybe<Scalars['Float']['output']>;
  settlementRail: Scalars['String']['output'];
  shippingFees?: Maybe<Scalars['Float']['output']>;
  status: Scalars['String']['output'];
  storeId: Scalars['String']['output'];
};

export type PendingImportedReviewIdsType = {
  __typename?: 'PendingImportedReviewIdsType';
  ids: Array<Scalars['String']['output']>;
  total: Scalars['Int']['output'];
};

export type PermissionCatalogType = {
  __typename?: 'PermissionCatalogType';
  domain: Scalars['String']['output'];
  sections: Array<PermissionSectionType>;
};

export type PermissionDefinitionType = {
  __typename?: 'PermissionDefinitionType';
  descriptionTh?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  labelTh: Scalars['String']['output'];
};

export type PermissionSectionType = {
  __typename?: 'PermissionSectionType';
  id: Scalars['String']['output'];
  labelTh: Scalars['String']['output'];
  permissions: Array<PermissionDefinitionType>;
};

export type PetTypeType = {
  __typename?: 'PetTypeType';
  approvalStatus: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  createdBy: Scalars['String']['output'];
  id: Scalars['String']['output'];
  imageUrl?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type PlatformAdType = {
  __typename?: 'PlatformAdType';
  endsAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['String']['output'];
  imageUrl: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  linkUrl?: Maybe<Scalars['String']['output']>;
  sortOrder: Scalars['Int']['output'];
  startsAt?: Maybe<Scalars['DateTime']['output']>;
  title: Scalars['String']['output'];
};

export type PlatformAnalyticsType = {
  __typename?: 'PlatformAnalyticsType';
  averageOrderValue: Scalars['Float']['output'];
  pendingStores: Scalars['Int']['output'];
  totalCustomers: Scalars['Int']['output'];
  totalOrders: Scalars['Int']['output'];
  totalRevenue: Scalars['Float']['output'];
  totalStores: Scalars['Int']['output'];
};

export type PlatformBannerType = {
  __typename?: 'PlatformBannerType';
  endsAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['String']['output'];
  imageUrl: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  linkUrl?: Maybe<Scalars['String']['output']>;
  mobileImageUrl?: Maybe<Scalars['String']['output']>;
  sortOrder: Scalars['Int']['output'];
  startsAt?: Maybe<Scalars['DateTime']['output']>;
  title: Scalars['String']['output'];
};

export type PlatformSettingsType = {
  __typename?: 'PlatformSettingsType';
  currency: Scalars['String']['output'];
  storefrontUrl: Scalars['String']['output'];
  supportEmail: Scalars['String']['output'];
};

export type PlatformSponsorType = {
  __typename?: 'PlatformSponsorType';
  endsAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['String']['output'];
  imageUrl: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  linkUrl?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  sortOrder: Scalars['Int']['output'];
  startsAt?: Maybe<Scalars['DateTime']['output']>;
};

export type PreviewEmailContentTemplateInput = {
  bodyHtml?: InputMaybe<Scalars['String']['input']>;
  containerId?: InputMaybe<Scalars['ID']['input']>;
  key: EmailTemplateKey;
  subjectTemplate?: InputMaybe<Scalars['String']['input']>;
  textTemplate?: InputMaybe<Scalars['String']['input']>;
  variablesJson?: InputMaybe<Scalars['String']['input']>;
};

export type PreviewMarketingAudienceInput = {
  audience?: InputMaybe<MarketingCampaignAudience>;
  campaignId?: InputMaybe<Scalars['String']['input']>;
  filter?: InputMaybe<MarketingSegmentFilterInput>;
  manualCustomerIds?: InputMaybe<Array<Scalars['String']['input']>>;
  segmentId?: InputMaybe<Scalars['String']['input']>;
};

export type PreviewStackedPromotionItemType = {
  __typename?: 'PreviewStackedPromotionItemType';
  code: Scalars['String']['output'];
  discountAmount: Scalars['Float']['output'];
  freeUnits: Scalars['Int']['output'];
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  scope: Scalars['String']['output'];
  storeId?: Maybe<Scalars['String']['output']>;
  type: Scalars['String']['output'];
};

export type PreviewStackedPromotionsInput = {
  guestPhone?: InputMaybe<Scalars['String']['input']>;
  lines?: InputMaybe<Array<ValidatePromotionLineInput>>;
  platformPromotionCodes?: InputMaybe<Array<Scalars['String']['input']>>;
  shippingFee?: InputMaybe<Scalars['Float']['input']>;
  storePromotionCodes?: InputMaybe<Array<Scalars['String']['input']>>;
  storeShippingFees?: InputMaybe<Array<PreviewStoreShippingFeeInput>>;
  subtotal: Scalars['Float']['input'];
};

export type PreviewStackedPromotionsResult = {
  __typename?: 'PreviewStackedPromotionsResult';
  discountAmount: Scalars['Float']['output'];
  freeUnits: Scalars['Int']['output'];
  items: Array<PreviewStackedPromotionItemType>;
};

export type PreviewStoreShippingFeeInput = {
  shippingFee: Scalars['Float']['input'];
  storeId: Scalars['String']['input'];
};

export type ProductConnection = {
  __typename?: 'ProductConnection';
  items: Array<ProductType>;
  pagination: PaginationMeta;
};

export type ProductImageType = {
  __typename?: 'ProductImageType';
  id: Scalars['String']['output'];
  imageUrl: Scalars['String']['output'];
  isThumbnail: Scalars['Boolean']['output'];
  sortOrder: Scalars['Int']['output'];
};

export enum ProductListingKind {
  Normal = 'NORMAL',
  Special = 'SPECIAL',
}

export type ProductPublishChecklistItemType = {
  __typename?: 'ProductPublishChecklistItemType';
  complete: Scalars['Boolean']['output'];
  key: Scalars['String']['output'];
};

export type ProductPublishChecklistType = {
  __typename?: 'ProductPublishChecklistType';
  canPublish: Scalars['Boolean']['output'];
  items: Array<ProductPublishChecklistItemType>;
  missingKeys: Array<Scalars['String']['output']>;
};

export type ProductReviewBreakdownType = {
  __typename?: 'ProductReviewBreakdownType';
  averageRating: Scalars['Float']['output'];
  productId: Scalars['String']['output'];
  productName: Scalars['String']['output'];
  reviewCount: Scalars['Int']['output'];
};

export type ProductSearchKeywordsType = {
  __typename?: 'ProductSearchKeywordsType';
  productId: Scalars['String']['output'];
  productName: Scalars['String']['output'];
  searchKeywords: Array<Scalars['String']['output']>;
  searchKeywordsExcluded: Array<Scalars['String']['output']>;
  searchKeywordsLearned: Array<Scalars['String']['output']>;
  searchKeywordsManual: Array<Scalars['String']['output']>;
};

export type ProductType = {
  __typename?: 'ProductType';
  averageRating: Scalars['Float']['output'];
  basePrice: Scalars['Float']['output'];
  brandId?: Maybe<Scalars['String']['output']>;
  brandName?: Maybe<Scalars['String']['output']>;
  category?: Maybe<Scalars['String']['output']>;
  categoryId?: Maybe<Scalars['String']['output']>;
  compareAtPrice?: Maybe<Scalars['Float']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  expiryDate?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  images?: Maybe<Array<ProductImageType>>;
  listingKind: Scalars['String']['output'];
  name: Scalars['String']['output'];
  petTypeId?: Maybe<Scalars['String']['output']>;
  reviewCount: Scalars['Int']['output'];
  slug: Scalars['String']['output'];
  soldCount: Scalars['Int']['output'];
  status: Scalars['String']['output'];
  store?: Maybe<StoreType>;
  storeId: Scalars['String']['output'];
  tagIds?: Maybe<Array<Scalars['String']['output']>>;
  tags: Array<Scalars['String']['output']>;
  thumbnailUrl?: Maybe<Scalars['String']['output']>;
  variants?: Maybe<Array<ProductVariantType>>;
  warning?: Maybe<Scalars['String']['output']>;
};

export type ProductVariantSyncImpactRemovedType = {
  __typename?: 'ProductVariantSyncImpactRemovedType';
  disposition: VariantRemovalDisposition;
  id: Scalars['String']['output'];
  openCartCount: Scalars['Int']['output'];
  optionKey: Scalars['String']['output'];
  optionsJson?: Maybe<Scalars['String']['output']>;
  reasons: Array<VariantRemovalBlockReason>;
  sku: Scalars['String']['output'];
};

export type ProductVariantSyncImpactType = {
  __typename?: 'ProductVariantSyncImpactType';
  blocked: Scalars['Boolean']['output'];
  kept: Scalars['Int']['output'];
  new: Scalars['Int']['output'];
  removed: Scalars['Int']['output'];
  removedVariants: Array<ProductVariantSyncImpactRemovedType>;
};

export type ProductVariantType = {
  __typename?: 'ProductVariantType';
  barcode?: Maybe<Scalars['String']['output']>;
  compareAtPrice?: Maybe<Scalars['Float']['output']>;
  id: Scalars['String']['output'];
  optionsJson?: Maybe<Scalars['String']['output']>;
  price: Scalars['Float']['output'];
  product?: Maybe<ProductType>;
  sku: Scalars['String']['output'];
  stockQuantity: Scalars['Int']['output'];
};

export type PromotionConnection = {
  __typename?: 'PromotionConnection';
  items: Array<PromotionType>;
  pagination: PaginationMeta;
};

export type PromotionEligibilityResult = {
  __typename?: 'PromotionEligibilityResult';
  code: Scalars['String']['output'];
  discountAmount?: Maybe<Scalars['Float']['output']>;
  eligible: Scalars['Boolean']['output'];
  freeUnits?: Maybe<Scalars['Int']['output']>;
  id?: Maybe<Scalars['String']['output']>;
  ineligibilityReason?: Maybe<Scalars['String']['output']>;
  name?: Maybe<Scalars['String']['output']>;
};

export type PromotionType = {
  __typename?: 'PromotionType';
  autoApply: Scalars['Boolean']['output'];
  code: Scalars['String']['output'];
  conditions?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  discountValue: Scalars['Float']['output'];
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  maxDiscountAmount?: Maybe<Scalars['Float']['output']>;
  minPurchaseAmount?: Maybe<Scalars['Float']['output']>;
  name: Scalars['String']['output'];
  priority: Scalars['Int']['output'];
  scope: Scalars['String']['output'];
  showInPromotionList: Scalars['Boolean']['output'];
  startsAt?: Maybe<Scalars['DateTime']['output']>;
  storeId?: Maybe<Scalars['String']['output']>;
  type: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
  usageCount: Scalars['Int']['output'];
  usageLimit?: Maybe<Scalars['Int']['output']>;
  usagePerCustomer: Scalars['Int']['output'];
};

export type PromotionValidationResult = {
  __typename?: 'PromotionValidationResult';
  code: Scalars['String']['output'];
  discountAmount: Scalars['Float']['output'];
  freeUnits?: Maybe<Scalars['Int']['output']>;
  ineligibilityReason?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  type: Scalars['String']['output'];
};

export type Query = {
  __typename?: 'Query';
  activePlatformPromotions: Array<PromotionType>;
  activeSaleCampaignItems: Array<ActiveSaleCampaignItemType>;
  activeSaleCampaignItemsForProducts: Array<ActiveSaleCampaignItemType>;
  activeStorePromotions: Array<PromotionType>;
  addresses: Array<SavedAddressType>;
  adminAuditLogs: AdminAuditLogConnection;
  adminBlogPost?: Maybe<BlogPostType>;
  adminBlogPosts: Array<BlogPostType>;
  adminBlogPostsConnection: BlogPostConnection;
  adminCustomer: AdminCustomerType;
  adminCustomerAddresses: Array<SavedAddressType>;
  adminCustomerDetail: AdminCustomerDetailType;
  adminCustomers: AdminCustomerConnection;
  adminOrder: AdminOrder;
  adminOrders: AdminOrderConnection;
  adminPermissionCatalog: PermissionCatalogType;
  adminProductSearchKeywordLookup: Array<ProductSearchKeywordsType>;
  adminRole: IamRoleType;
  adminRoles: Array<IamRoleType>;
  adminStore: AdminStoreType;
  adminStorePayoutSummary: PayoutSummaryType;
  adminStorePayouts: PayoutConnection;
  adminStoreReactivationRequests: Array<StoreReactivationRequestType>;
  adminStoreRequests: Array<StoreRequestType>;
  adminStoreShippingOptions: Array<StoreShippingOptionType>;
  adminStores: AdminStoreConnection;
  adminTeamMembers: Array<AdminTeamMemberType>;
  adminVendor: AdminVendorType;
  adminVendorDetail: AdminVendorDetailType;
  adminVendors: AdminVendorConnection;
  allPlatformAds: Array<PlatformAdType>;
  allPlatformBanners: Array<PlatformBannerType>;
  allPlatformSponsors: Array<PlatformSponsorType>;
  approvedBrands: Array<BrandType>;
  approvedCategories: Array<CategoryType>;
  approvedPetTypes: Array<PetTypeType>;
  approvedTags: Array<TagType>;
  bankTransferDetails?: Maybe<BankTransferDetailsType>;
  bankTransferSettings: BankTransferSettingsType;
  blogPostBySlug?: Maybe<BlogPostType>;
  blogPosts: BlogPostConnection;
  brandDeleteImpact: TaxonomyDeleteImpactType;
  cardTransportPublicKey: Scalars['String']['output'];
  cart: CartType;
  categoryDeleteImpact: TaxonomyDeleteImpactType;
  customerExistsByPhone: CustomerExistsByPhonePayload;
  customerPurchaseSummary: CustomerPurchaseSummaryType;
  customerReviewableItems: Array<CustomerReviewableItemType>;
  emailContainer?: Maybe<EmailContainerType>;
  emailContainers: Array<EmailContainerType>;
  emailContentTemplate?: Maybe<EmailContentTemplateType>;
  emailContentTemplateByKey?: Maybe<EmailContentTemplateType>;
  emailContentTemplates: Array<EmailContentTemplateType>;
  exportSearchAnalyticsCsv: Scalars['String']['output'];
  favorites: Array<FavoriteType>;
  getAdminInvitationByToken: AdminInvitationType;
  getPasswordResetTokenStatus: PasswordResetTokenStatusType;
  getStoreInvitationByToken: StoreInvitationPreviewType;
  getVendorInvitationByToken: VendorInvitationPreviewType;
  /** GraphQL API health check */
  health: HealthStatus;
  latestPurchaseProduct?: Maybe<ProductType>;
  latestPurchaseProducts: Array<ProductType>;
  loginPageImages: LoginPageImagesType;
  marketingEmailAutomations: Array<MarketingEmailAutomationType>;
  marketingEmailCampaign: MarketingEmailCampaignType;
  marketingEmailCampaignDeliveries: MarketingEmailDeliveryConnection;
  marketingEmailCampaignStats: MarketingCampaignStatsType;
  marketingEmailCampaigns: MarketingEmailCampaignConnection;
  marketingEmailOverview: MarketingEmailOverviewType;
  marketingEmailSegment: MarketingEmailSegmentType;
  marketingEmailSegments: Array<MarketingEmailSegmentType>;
  marketingEmailTemplate: MarketingEmailTemplateType;
  marketingEmailTemplates: Array<MarketingEmailTemplateType>;
  me: MeResult;
  myAdminPermissions: MyPermissionsPayload;
  myBrandProposals: Array<BrandType>;
  myCategoryProposals: Array<CategoryType>;
  myPendingAdminInvitations: Array<MyPendingAdminInvitationType>;
  myPendingStoreInvitations: Array<MyPendingStoreInvitationType>;
  myPendingVendorInvitations: Array<VendorInvitationType>;
  myPetTypeProposals: Array<PetTypeType>;
  myReviews: Array<CustomerReviewType>;
  myStore: MyStoreType;
  myStorePermissions: MyPermissionsPayload;
  myStoreRequests: Array<StoreRequestType>;
  myStoreShippingOptions: Array<StoreShippingOptionType>;
  myStores: Array<VendorStoreType>;
  myTagProposals: Array<TagType>;
  notifications: Array<NotificationType>;
  order: OrderType;
  orderAuditLog: OrderAuditLogType;
  orderTracking: OrderTrackingType;
  orders: OrderConnection;
  payment: PaymentType;
  paymentByOrderId: PaymentType;
  paymentMethods: Array<SavedPaymentMethodType>;
  pendingAdminInvitations: Array<AdminInvitationType>;
  pendingBankTransferOrders: OrderConnection;
  pendingBrands: Array<BrandType>;
  pendingCategories: Array<CategoryType>;
  pendingImportedReviewIds: PendingImportedReviewIdsType;
  pendingImportedReviews: AdminImportedReviewConnection;
  pendingManualPayouts: AdminManualPayoutConnection;
  pendingPetTypes: Array<PetTypeType>;
  pendingStoreRequests: Array<StoreRequestType>;
  pendingStores: Array<StoreType>;
  pendingTags: Array<TagType>;
  pendingVendorInvitations: Array<VendorInvitationType>;
  petTypeDeleteImpact: TaxonomyDeleteImpactType;
  platformAds: Array<PlatformAdType>;
  platformAnalytics: PlatformAnalyticsType;
  platformBanners: Array<PlatformBannerType>;
  platformPromotions: PromotionConnection;
  platformSalesByCategory: Array<SalesBreakdownItemType>;
  platformSalesByPaymentMethod: Array<SalesBreakdownItemType>;
  platformSalesOverTime: Array<SalesTimePointType>;
  platformSettings: PlatformSettingsType;
  platformSponsors: Array<PlatformSponsorType>;
  platformTopProducts: Array<TopProductType>;
  platformTopStores: Array<TopStoreType>;
  previewMarketingEmailAudience: MarketingAudiencePreviewType;
  product: ProductType;
  productByPath: ProductType;
  productBySlug: ProductType;
  productPublishChecklist: ProductPublishChecklistType;
  productReviews: Array<ReviewType>;
  productSearchKeywords: ProductSearchKeywordsType;
  productVariantSyncImpact: ProductVariantSyncImpactType;
  products: ProductConnection;
  promotion: PromotionType;
  recommendedProducts: Array<ProductType>;
  rejectedBrands: Array<BrandType>;
  rejectedCategories: Array<CategoryType>;
  rejectedPetTypes: Array<PetTypeType>;
  rejectedTags: Array<TagType>;
  saleCampaign: SaleCampaignType;
  searchAnalyticsSuggestionCtr: Array<SearchSuggestionCtrRowType>;
  searchAnalyticsSummary: SearchAnalyticsSummaryType;
  searchAnalyticsTopQueries: Array<SearchAnalyticsQueryRowType>;
  searchAnalyticsZeroResultQueries: Array<SearchAnalyticsQueryRowType>;
  searchKeywordRules: Array<SearchKeywordRuleType>;
  searchRankingWeights: SearchRankingWeightsType;
  searchRecoverySuggestions: Array<Scalars['String']['output']>;
  searchSuggestions: SearchSuggestionsPayloadType;
  searchSynonyms: Array<SearchSynonymType>;
  shippingProviders: Array<ShippingProviderType>;
  store: StoreType;
  storeAnalytics: StoreAnalyticsType;
  storeApiKeys: Array<StoreApiKeyType>;
  storeBySlug: StoreType;
  storeCustomerSummary: StoreCustomerSummaryType;
  storeInvitations: Array<StoreMemberInvitationType>;
  storeMembers: Array<StoreMemberType>;
  storePayoutSummary: PayoutSummaryType;
  storePayouts: PayoutConnection;
  storePermissionCatalog: PermissionCatalogType;
  storeProductReviews: StoreProductReviewConnection;
  storePromotions: PromotionConnection;
  storeReactivationRequests: Array<StoreReactivationRequestType>;
  storeReviewSummary: StoreReviewSummaryType;
  storeReviews: Array<StoreProductReviewType>;
  storeRoles: Array<IamRoleType>;
  storeSaleCampaigns: Array<SaleCampaignType>;
  storeShippingOptions: Array<StoreShippingOptionType>;
  storefrontMaintenance: StorefrontMaintenanceType;
  stores: Array<StoreType>;
  tagDeleteImpact: TaxonomyDeleteImpactType;
  topProducts: Array<TopProductType>;
  unreadNotificationsCount: Scalars['Int']['output'];
  validatePromotion: PromotionValidationResult;
  validatePromotions: ValidatePromotionsResult;
  vendorCustomer: VendorCustomerType;
  vendorCustomerDetail: VendorCustomerDetailType;
  vendorCustomers: VendorCustomerConnection;
  vendorOrder: OrderType;
  vendorOrders: VendorOrderConnection;
  vendorProduct: ProductType;
  vendorProductLearnedSearchKeywords: Array<Scalars['String']['output']>;
  vendorProducts: ProductConnection;
  vendorPublishableProductIds: VendorPublishableProductIdsType;
  vendorPublishableProducts: ProductConnection;
};

export type QueryActiveSaleCampaignItemsArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryActiveSaleCampaignItemsForProductsArgs = {
  productIds: Array<Scalars['String']['input']>;
};

export type QueryActiveStorePromotionsArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryAdminAuditLogsArgs = {
  filter?: InputMaybe<AdminAuditLogFilterInput>;
  limit?: Scalars['Int']['input'];
  page?: Scalars['Int']['input'];
};

export type QueryAdminBlogPostArgs = {
  id: Scalars['ID']['input'];
};

export type QueryAdminBlogPostsConnectionArgs = {
  input?: InputMaybe<BlogPostsQueryInput>;
};

export type QueryAdminCustomerArgs = {
  id: Scalars['String']['input'];
};

export type QueryAdminCustomerAddressesArgs = {
  customerId: Scalars['String']['input'];
};

export type QueryAdminCustomerDetailArgs = {
  id: Scalars['String']['input'];
};

export type QueryAdminCustomersArgs = {
  limit?: Scalars['Int']['input'];
  page?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
};

export type QueryAdminOrderArgs = {
  id: Scalars['String']['input'];
};

export type QueryAdminOrdersArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};

export type QueryAdminProductSearchKeywordLookupArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  query: Scalars['String']['input'];
};

export type QueryAdminRoleArgs = {
  roleId: Scalars['String']['input'];
};

export type QueryAdminStoreArgs = {
  id: Scalars['String']['input'];
};

export type QueryAdminStorePayoutSummaryArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryAdminStorePayoutsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  storeId: Scalars['String']['input'];
};

export type QueryAdminStoreReactivationRequestsArgs = {
  status?: InputMaybe<Scalars['String']['input']>;
};

export type QueryAdminStoreShippingOptionsArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryAdminStoresArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};

export type QueryAdminVendorArgs = {
  id: Scalars['String']['input'];
};

export type QueryAdminVendorDetailArgs = {
  id: Scalars['String']['input'];
};

export type QueryAdminVendorsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  sort?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};

export type QueryBlogPostBySlugArgs = {
  slug: Scalars['String']['input'];
};

export type QueryBlogPostsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryBrandDeleteImpactArgs = {
  brandId: Scalars['String']['input'];
};

export type QueryCartArgs = {
  sessionId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryCategoryDeleteImpactArgs = {
  categoryId: Scalars['String']['input'];
};

export type QueryCustomerExistsByPhoneArgs = {
  input: CustomerExistsByPhoneInput;
};

export type QueryCustomerPurchaseSummaryArgs = {
  customerId: Scalars['String']['input'];
  month: Scalars['Int']['input'];
  year: Scalars['Int']['input'];
};

export type QueryEmailContainerArgs = {
  id: Scalars['ID']['input'];
};

export type QueryEmailContentTemplateArgs = {
  id: Scalars['ID']['input'];
};

export type QueryEmailContentTemplateByKeyArgs = {
  key: EmailTemplateKey;
};

export type QueryExportSearchAnalyticsCsvArgs = {
  fromDate?: InputMaybe<Scalars['DateTime']['input']>;
  toDate?: InputMaybe<Scalars['DateTime']['input']>;
};

export type QueryFavoritesArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryGetAdminInvitationByTokenArgs = {
  token: Scalars['String']['input'];
};

export type QueryGetPasswordResetTokenStatusArgs = {
  token: Scalars['String']['input'];
};

export type QueryGetStoreInvitationByTokenArgs = {
  token: Scalars['String']['input'];
};

export type QueryGetVendorInvitationByTokenArgs = {
  token: Scalars['String']['input'];
};

export type QueryLatestPurchaseProductsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryMarketingEmailCampaignArgs = {
  id: Scalars['String']['input'];
};

export type QueryMarketingEmailCampaignDeliveriesArgs = {
  campaignId: Scalars['String']['input'];
  limit?: Scalars['Int']['input'];
  page?: Scalars['Int']['input'];
};

export type QueryMarketingEmailCampaignStatsArgs = {
  campaignId: Scalars['String']['input'];
};

export type QueryMarketingEmailCampaignsArgs = {
  limit?: Scalars['Int']['input'];
  page?: Scalars['Int']['input'];
};

export type QueryMarketingEmailSegmentArgs = {
  id: Scalars['String']['input'];
};

export type QueryMarketingEmailTemplateArgs = {
  id: Scalars['String']['input'];
};

export type QueryMyReviewsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  offset?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryMyStoreArgs = {
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryMyStorePermissionsArgs = {
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryMyStoreShippingOptionsArgs = {
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryNotificationsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  unreadOnly?: InputMaybe<Scalars['Boolean']['input']>;
};

export type QueryOrderArgs = {
  id: Scalars['String']['input'];
};

export type QueryOrderAuditLogArgs = {
  orderId: Scalars['String']['input'];
  storeId: Scalars['String']['input'];
};

export type QueryOrderTrackingArgs = {
  orderNumber: Scalars['String']['input'];
  phoneLast4: Scalars['String']['input'];
};

export type QueryOrdersArgs = {
  filter?: InputMaybe<CustomerOrderListFilter>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryPaymentArgs = {
  guestPayToken?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
};

export type QueryPaymentByOrderIdArgs = {
  guestPayToken?: InputMaybe<Scalars['String']['input']>;
  orderId: Scalars['String']['input'];
};

export type QueryPendingBankTransferOrdersArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryPendingImportedReviewsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryPendingManualPayoutsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryPetTypeDeleteImpactArgs = {
  petTypeId: Scalars['String']['input'];
};

export type QueryPlatformAnalyticsArgs = {
  fromDate?: InputMaybe<Scalars['String']['input']>;
  toDate?: InputMaybe<Scalars['String']['input']>;
};

export type QueryPlatformPromotionsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryPlatformSalesByCategoryArgs = {
  fromDate?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  toDate?: InputMaybe<Scalars['String']['input']>;
};

export type QueryPlatformSalesByPaymentMethodArgs = {
  fromDate?: InputMaybe<Scalars['String']['input']>;
  toDate?: InputMaybe<Scalars['String']['input']>;
};

export type QueryPlatformSalesOverTimeArgs = {
  fromDate?: InputMaybe<Scalars['String']['input']>;
  toDate?: InputMaybe<Scalars['String']['input']>;
};

export type QueryPlatformTopProductsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryPlatformTopStoresArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryPreviewMarketingEmailAudienceArgs = {
  input: PreviewMarketingAudienceInput;
  limit?: Scalars['Int']['input'];
  page?: Scalars['Int']['input'];
};

export type QueryProductArgs = {
  id: Scalars['String']['input'];
};

export type QueryProductByPathArgs = {
  path: Scalars['String']['input'];
};

export type QueryProductBySlugArgs = {
  slug: Scalars['String']['input'];
  storeId: Scalars['String']['input'];
};

export type QueryProductPublishChecklistArgs = {
  productId: Scalars['String']['input'];
};

export type QueryProductReviewsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  productId: Scalars['String']['input'];
};

export type QueryProductSearchKeywordsArgs = {
  productId: Scalars['String']['input'];
};

export type QueryProductVariantSyncImpactArgs = {
  productId: Scalars['String']['input'];
  variants: Array<SyncProductVariantItemInput>;
};

export type QueryProductsArgs = {
  brandIds?: InputMaybe<Array<Scalars['String']['input']>>;
  category?: InputMaybe<Scalars['String']['input']>;
  includeSpecial?: InputMaybe<Scalars['Boolean']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  maxPrice?: InputMaybe<Scalars['Int']['input']>;
  minPrice?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  petTypeIds?: InputMaybe<Array<Scalars['String']['input']>>;
  search?: InputMaybe<Scalars['String']['input']>;
  searchContext?: InputMaybe<SearchContextInput>;
  sessionId?: InputMaybe<Scalars['String']['input']>;
  sortBy?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['String']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
  tag?: InputMaybe<Scalars['String']['input']>;
};

export type QueryPromotionArgs = {
  id: Scalars['String']['input'];
};

export type QueryRecommendedProductsArgs = {
  excludeProductIds?: InputMaybe<Array<Scalars['String']['input']>>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  searchContext?: InputMaybe<SearchContextInput>;
  sessionId?: InputMaybe<Scalars['String']['input']>;
  shuffleSeed?: InputMaybe<Scalars['String']['input']>;
};

export type QuerySaleCampaignArgs = {
  id: Scalars['String']['input'];
};

export type QuerySearchAnalyticsSuggestionCtrArgs = {
  fromDate?: InputMaybe<Scalars['DateTime']['input']>;
  toDate?: InputMaybe<Scalars['DateTime']['input']>;
};

export type QuerySearchAnalyticsSummaryArgs = {
  fromDate?: InputMaybe<Scalars['DateTime']['input']>;
  toDate?: InputMaybe<Scalars['DateTime']['input']>;
};

export type QuerySearchAnalyticsTopQueriesArgs = {
  fromDate?: InputMaybe<Scalars['DateTime']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  toDate?: InputMaybe<Scalars['DateTime']['input']>;
};

export type QuerySearchAnalyticsZeroResultQueriesArgs = {
  fromDate?: InputMaybe<Scalars['DateTime']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  toDate?: InputMaybe<Scalars['DateTime']['input']>;
};

export type QuerySearchRecoverySuggestionsArgs = {
  query: Scalars['String']['input'];
};

export type QuerySearchSuggestionsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  query: Scalars['String']['input'];
  sessionId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryShippingProvidersArgs = {
  includeInactive?: InputMaybe<Scalars['Boolean']['input']>;
};

export type QueryStoreArgs = {
  id: Scalars['String']['input'];
};

export type QueryStoreAnalyticsArgs = {
  fromDate?: InputMaybe<Scalars['String']['input']>;
  storeId: Scalars['String']['input'];
  toDate?: InputMaybe<Scalars['String']['input']>;
};

export type QueryStoreApiKeysArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryStoreBySlugArgs = {
  slug: Scalars['String']['input'];
};

export type QueryStoreCustomerSummaryArgs = {
  month: Scalars['Int']['input'];
  storeId: Scalars['String']['input'];
  year: Scalars['Int']['input'];
};

export type QueryStoreInvitationsArgs = {
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryStoreMembersArgs = {
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryStorePayoutsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
};

export type QueryStoreProductReviewsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  ratingFilter?: InputMaybe<Scalars['String']['input']>;
  replyFilter?: InputMaybe<Scalars['String']['input']>;
  storeId: Scalars['String']['input'];
};

export type QueryStorePromotionsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  storeId: Scalars['String']['input'];
};

export type QueryStoreReactivationRequestsArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryStoreReviewSummaryArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryStoreReviewsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  storeId: Scalars['String']['input'];
};

export type QueryStoreRolesArgs = {
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryStoreSaleCampaignsArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryStoreShippingOptionsArgs = {
  storeId: Scalars['String']['input'];
};

export type QueryTagDeleteImpactArgs = {
  tagId: Scalars['String']['input'];
};

export type QueryTopProductsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  storeId: Scalars['String']['input'];
};

export type QueryValidatePromotionArgs = {
  input: ValidatePromotionInput;
};

export type QueryValidatePromotionsArgs = {
  input: ValidatePromotionsInput;
};

export type QueryVendorCustomerArgs = {
  id: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryVendorCustomerDetailArgs = {
  id: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryVendorCustomersArgs = {
  limit?: Scalars['Int']['input'];
  page?: Scalars['Int']['input'];
  search?: InputMaybe<Scalars['String']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryVendorOrderArgs = {
  id: Scalars['String']['input'];
  storeId: Scalars['String']['input'];
};

export type QueryVendorOrdersArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  paymentMethod?: InputMaybe<Scalars['String']['input']>;
  queue?: InputMaybe<VendorOrderQueueFilter>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
  storeId: Scalars['String']['input'];
};

export type QueryVendorProductArgs = {
  id: Scalars['String']['input'];
};

export type QueryVendorProductLearnedSearchKeywordsArgs = {
  productId: Scalars['String']['input'];
};

export type QueryVendorProductsArgs = {
  brandIds?: InputMaybe<Array<Scalars['String']['input']>>;
  category?: InputMaybe<Scalars['String']['input']>;
  limit?: InputMaybe<Scalars['Int']['input']>;
  maxPrice?: InputMaybe<Scalars['Float']['input']>;
  minPrice?: InputMaybe<Scalars['Float']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  petTypeIds?: InputMaybe<Array<Scalars['String']['input']>>;
  search?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
  tag?: InputMaybe<Scalars['String']['input']>;
};

export type QueryVendorPublishableProductIdsArgs = {
  search?: InputMaybe<Scalars['String']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type QueryVendorPublishableProductsArgs = {
  limit?: InputMaybe<Scalars['Int']['input']>;
  page?: InputMaybe<Scalars['Int']['input']>;
  search?: InputMaybe<Scalars['String']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type ReactivateAccountInput = {
  reactivationToken: Scalars['String']['input'];
};

export type ReapplySearchKeywordsResultType = {
  __typename?: 'ReapplySearchKeywordsResultType';
  updated: Scalars['Int']['output'];
};

export type RecordSearchKeywordSignalInput = {
  productId: Scalars['String']['input'];
  query: Scalars['String']['input'];
  sessionId: Scalars['String']['input'];
  source: Scalars['String']['input'];
};

export type RecordSearchKeywordSignalResultType = {
  __typename?: 'RecordSearchKeywordSignalResultType';
  promoted: Scalars['Boolean']['output'];
  recorded: Scalars['Boolean']['output'];
};

export type RefreshTokenInput = {
  refreshToken: Scalars['String']['input'];
};

export type RegisterStoreInput = {
  address?: InputMaybe<Scalars['String']['input']>;
  bankAccountName?: InputMaybe<Scalars['String']['input']>;
  bankAccountNumber?: InputMaybe<Scalars['String']['input']>;
  bankName?: InputMaybe<Scalars['String']['input']>;
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  contactPhone?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  name: Scalars['String']['input'];
  ownerEmail: Scalars['String']['input'];
  ownerFullName: Scalars['String']['input'];
  ownerPassword: Scalars['String']['input'];
};

export type RegisterVendorInput = {
  email: Scalars['String']['input'];
  fullName: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type RejectManualPayoutInput = {
  notes?: InputMaybe<Scalars['String']['input']>;
  payoutId?: InputMaybe<Scalars['String']['input']>;
  storeId: Scalars['String']['input'];
};

export type RejectStoreInput = {
  rejectionReason?: InputMaybe<Scalars['String']['input']>;
  storeId: Scalars['String']['input'];
};

export type RejectStoreReactivationRequestInput = {
  id: Scalars['String']['input'];
  reviewNote?: InputMaybe<Scalars['String']['input']>;
};

export type RejectStoreRequestInput = {
  id: Scalars['String']['input'];
  reason?: InputMaybe<Scalars['String']['input']>;
};

export type RemoveCartItemInput = {
  itemId: Scalars['String']['input'];
  sessionId?: InputMaybe<Scalars['String']['input']>;
};

export type RequestPasswordResetInput = {
  email: Scalars['String']['input'];
};

export type ResetPasswordInput = {
  newPassword: Scalars['String']['input'];
  token: Scalars['String']['input'];
};

export type ReviewImageType = {
  __typename?: 'ReviewImageType';
  id: Scalars['String']['output'];
  url: Scalars['String']['output'];
};

export type ReviewReplyType = {
  __typename?: 'ReviewReplyType';
  body: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type ReviewType = {
  __typename?: 'ReviewType';
  comment?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  customerName: Scalars['String']['output'];
  customerProfilePhotoUrl?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  images: Array<ReviewImageType>;
  productId: Scalars['String']['output'];
  rating: Scalars['Int']['output'];
  reply?: Maybe<ReviewReplyType>;
  source: Scalars['String']['output'];
  status: Scalars['String']['output'];
  variantOptions?: Maybe<Scalars['String']['output']>;
};

export type SaleCampaignItemInput = {
  compareAtPrice?: InputMaybe<Scalars['Float']['input']>;
  discountPercent: Scalars['Float']['input'];
  productId: Scalars['String']['input'];
  variantId?: InputMaybe<Scalars['String']['input']>;
};

export type SaleCampaignItemType = {
  __typename?: 'SaleCampaignItemType';
  campaignId: Scalars['String']['output'];
  compareAtPrice?: Maybe<Scalars['Float']['output']>;
  discountPercent?: Maybe<Scalars['Float']['output']>;
  id: Scalars['String']['output'];
  productId: Scalars['String']['output'];
  productName?: Maybe<Scalars['String']['output']>;
  variantId?: Maybe<Scalars['String']['output']>;
  variantSku?: Maybe<Scalars['String']['output']>;
};

export type SaleCampaignType = {
  __typename?: 'SaleCampaignType';
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  expiresAt?: Maybe<Scalars['DateTime']['output']>;
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  items: Array<SaleCampaignItemType>;
  name: Scalars['String']['output'];
  priority: Scalars['Int']['output'];
  startsAt?: Maybe<Scalars['DateTime']['output']>;
  storeId: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type SalesBreakdownItemType = {
  __typename?: 'SalesBreakdownItemType';
  label: Scalars['String']['output'];
  orderCount: Scalars['Int']['output'];
  revenue: Scalars['Float']['output'];
};

export type SalesTimePointType = {
  __typename?: 'SalesTimePointType';
  date: Scalars['String']['output'];
  orderCount: Scalars['Int']['output'];
  revenue: Scalars['Float']['output'];
};

export type SaveCardOnPaymentInput = {
  cardCipher: Scalars['String']['input'];
  isDefault?: InputMaybe<Scalars['Boolean']['input']>;
};

export type SavedAddressType = {
  __typename?: 'SavedAddressType';
  addressLine1: Scalars['String']['output'];
  addressLine2?: Maybe<Scalars['String']['output']>;
  amphoe: Scalars['String']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['String']['output'];
  isDefault: Scalars['Boolean']['output'];
  label?: Maybe<Scalars['String']['output']>;
  phone: Scalars['String']['output'];
  postalCode: Scalars['String']['output'];
  province: Scalars['String']['output'];
  tumbon?: Maybe<Scalars['String']['output']>;
};

export type SavedPaymentMethodType = {
  __typename?: 'SavedPaymentMethodType';
  brand: Scalars['String']['output'];
  expiryMonth: Scalars['Int']['output'];
  expiryYear: Scalars['Int']['output'];
  id: Scalars['String']['output'];
  isDefault: Scalars['Boolean']['output'];
  lastFour: Scalars['String']['output'];
  psp?: Maybe<Scalars['String']['output']>;
  type: Scalars['String']['output'];
};

export type SearchAnalyticsQueryRowType = {
  __typename?: 'SearchAnalyticsQueryRowType';
  avgResultCount: Scalars['Float']['output'];
  query: Scalars['String']['output'];
  searchCount: Scalars['Int']['output'];
};

export type SearchAnalyticsSummaryType = {
  __typename?: 'SearchAnalyticsSummaryType';
  avgLatencyMs: Scalars['Float']['output'];
  avgResultsPerQuery: Scalars['Float']['output'];
  totalSearches: Scalars['Int']['output'];
  uniqueQueries: Scalars['Int']['output'];
  zeroResultRate: Scalars['Float']['output'];
};

export type SearchContextInput = {
  recentProductIds?: InputMaybe<Array<Scalars['String']['input']>>;
  recentQueries?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type SearchKeywordRuleType = {
  __typename?: 'SearchKeywordRuleType';
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  keyword: Scalars['String']['output'];
  matchTerms: Array<Scalars['String']['output']>;
  updatedAt: Scalars['DateTime']['output'];
};

export type SearchProductSuggestionType = {
  __typename?: 'SearchProductSuggestionType';
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  storeSlug: Scalars['String']['output'];
  thumbnailUrl?: Maybe<Scalars['String']['output']>;
};

export type SearchQuerySuggestionType = {
  __typename?: 'SearchQuerySuggestionType';
  query: Scalars['String']['output'];
};

export type SearchRankingWeightsType = {
  __typename?: 'SearchRankingWeightsType';
  averageRating: Scalars['Float']['output'];
  personalizationCap: Scalars['Float']['output'];
  prefixBoost: Scalars['Float']['output'];
  reviewCount: Scalars['Float']['output'];
  rrfK: Scalars['Int']['output'];
  soldCount: Scalars['Float']['output'];
  text: Scalars['Float']['output'];
  trigramFallbackThreshold: Scalars['Int']['output'];
  trigramMinSimilarity: Scalars['Float']['output'];
};

export type SearchSuggestionCtrRowType = {
  __typename?: 'SearchSuggestionCtrRowType';
  clicks: Scalars['Int']['output'];
  ctr: Scalars['Float']['output'];
  impressions: Scalars['Int']['output'];
  prefixBucket: Scalars['String']['output'];
};

export type SearchSuggestionsPayloadType = {
  __typename?: 'SearchSuggestionsPayloadType';
  products: Array<SearchProductSuggestionType>;
  queries: Array<SearchQuerySuggestionType>;
};

export type SearchSynonymType = {
  __typename?: 'SearchSynonymType';
  expansion: Scalars['String']['output'];
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  terms: Array<Scalars['String']['output']>;
  updatedAt: Scalars['DateTime']['output'];
};

export type SendCustomerOtpInput = {
  phone: Scalars['String']['input'];
};

export type SendCustomerOtpPayload = {
  __typename?: 'SendCustomerOtpPayload';
  message: Scalars['String']['output'];
  referenceCode: Scalars['String']['output'];
};

export type SendTestEmailContentTemplateInput = {
  bodyHtml?: InputMaybe<Scalars['String']['input']>;
  containerId?: InputMaybe<Scalars['ID']['input']>;
  key: EmailTemplateKey;
  subjectTemplate?: InputMaybe<Scalars['String']['input']>;
  textTemplate?: InputMaybe<Scalars['String']['input']>;
  toEmail?: InputMaybe<Scalars['String']['input']>;
  variablesJson?: InputMaybe<Scalars['String']['input']>;
};

export type SetCategoryImageInput = {
  categoryId: Scalars['String']['input'];
  imageUrl: Scalars['String']['input'];
};

export type SetPetTypeImageInput = {
  imageUrl: Scalars['String']['input'];
  petTypeId: Scalars['String']['input'];
};

export type SettleManualPayoutInput = {
  notes?: InputMaybe<Scalars['String']['input']>;
  payoutId?: InputMaybe<Scalars['String']['input']>;
  storeId: Scalars['String']['input'];
};

export type ShipVendorOrderInput = {
  fulfillmentProvider: Scalars['String']['input'];
  orderId: Scalars['String']['input'];
  trackingNumber: Scalars['String']['input'];
  trackingUrl?: InputMaybe<Scalars['String']['input']>;
};

export type ShippingAddressInput = {
  addressLine1: Scalars['String']['input'];
  addressLine2?: InputMaybe<Scalars['String']['input']>;
  amphoe: Scalars['String']['input'];
  city?: InputMaybe<Scalars['String']['input']>;
  postalCode: Scalars['String']['input'];
  province: Scalars['String']['input'];
  recipientName: Scalars['String']['input'];
  recipientPhone: Scalars['String']['input'];
  tumbon?: InputMaybe<Scalars['String']['input']>;
};

export type ShippingProviderType = {
  __typename?: 'ShippingProviderType';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type StoreAnalyticsType = {
  __typename?: 'StoreAnalyticsType';
  pendingOrders: Scalars['Int']['output'];
  recentOrders: Scalars['Int']['output'];
  totalOrders: Scalars['Int']['output'];
  totalProducts: Scalars['Int']['output'];
  totalRevenue: Scalars['Float']['output'];
};

export type StoreApiKeyType = {
  __typename?: 'StoreApiKeyType';
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  keyPrefix: Scalars['String']['output'];
  lastUsedAt?: Maybe<Scalars['DateTime']['output']>;
  name: Scalars['String']['output'];
  revokedAt?: Maybe<Scalars['DateTime']['output']>;
};

export type StoreCustomerSummaryType = {
  __typename?: 'StoreCustomerSummaryType';
  averageOrderValue?: Maybe<Scalars['Float']['output']>;
  buyersInMonth: Scalars['Int']['output'];
  lifetimeMonths?: Maybe<Scalars['Float']['output']>;
  month: Scalars['Int']['output'];
  newCustomerCount: Scalars['Int']['output'];
  oldCustomerCount: Scalars['Int']['output'];
  oldCustomerPercent?: Maybe<Scalars['Float']['output']>;
  orderCount: Scalars['Int']['output'];
  purchasesPerMonth?: Maybe<Scalars['Float']['output']>;
  repeatRate?: Maybe<Scalars['Float']['output']>;
  totalCustomers: Scalars['Int']['output'];
  year: Scalars['Int']['output'];
};

export type StoreInvitationPreviewType = {
  __typename?: 'StoreInvitationPreviewType';
  email: Scalars['String']['output'];
  expiresAt: Scalars['String']['output'];
  role: Scalars['String']['output'];
  storeName: Scalars['String']['output'];
  userExists: Scalars['Boolean']['output'];
};

export type StoreMemberInvitationType = {
  __typename?: 'StoreMemberInvitationType';
  email: Scalars['String']['output'];
  expiresAt: Scalars['String']['output'];
  id: Scalars['String']['output'];
  role: Scalars['String']['output'];
  status: Scalars['String']['output'];
  storeId: Scalars['String']['output'];
};

export type StoreMemberType = {
  __typename?: 'StoreMemberType';
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  role: Scalars['String']['output'];
  storeId: Scalars['String']['output'];
  userId: Scalars['String']['output'];
};

export type StoreProductReviewConnection = {
  __typename?: 'StoreProductReviewConnection';
  items: Array<StoreProductReviewType>;
  pagination: PaginationMeta;
};

export type StoreProductReviewType = {
  __typename?: 'StoreProductReviewType';
  comment?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  customerId?: Maybe<Scalars['String']['output']>;
  customerName: Scalars['String']['output'];
  customerProfilePhotoUrl?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  images: Array<ReviewImageType>;
  productId: Scalars['String']['output'];
  productImageUrl?: Maybe<Scalars['String']['output']>;
  productName: Scalars['String']['output'];
  productSlug?: Maybe<Scalars['String']['output']>;
  rating: Scalars['Int']['output'];
  reply?: Maybe<ReviewReplyType>;
  variantOptions?: Maybe<Scalars['String']['output']>;
};

export type StoreReactivationRequestImageType = {
  __typename?: 'StoreReactivationRequestImageType';
  id: Scalars['String']['output'];
  imageUrl: Scalars['String']['output'];
  sortOrder: Scalars['Int']['output'];
};

export type StoreReactivationRequestType = {
  __typename?: 'StoreReactivationRequestType';
  content: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  images: Array<StoreReactivationRequestImageType>;
  reviewNote?: Maybe<Scalars['String']['output']>;
  reviewedAt?: Maybe<Scalars['DateTime']['output']>;
  status: Scalars['String']['output'];
  storeId: Scalars['String']['output'];
  storeName: Scalars['String']['output'];
  submittedByEmail?: Maybe<Scalars['String']['output']>;
  submittedByFullName?: Maybe<Scalars['String']['output']>;
  submittedByUserId: Scalars['String']['output'];
  title: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type StoreRequestType = {
  __typename?: 'StoreRequestType';
  address?: Maybe<Scalars['String']['output']>;
  contactEmail?: Maybe<Scalars['String']['output']>;
  contactPhone?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  createdStoreId?: Maybe<Scalars['String']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  logoUrl?: Maybe<Scalars['String']['output']>;
  rejectionReason?: Maybe<Scalars['String']['output']>;
  status: Scalars['String']['output'];
  storeName: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
  vendorUserId: Scalars['String']['output'];
};

export type StoreReviewSummaryType = {
  __typename?: 'StoreReviewSummaryType';
  averageRating: Scalars['Float']['output'];
  productBreakdown: Array<ProductReviewBreakdownType>;
  rating1Count: Scalars['Int']['output'];
  rating2Count: Scalars['Int']['output'];
  rating3Count: Scalars['Int']['output'];
  rating4Count: Scalars['Int']['output'];
  rating5Count: Scalars['Int']['output'];
  totalCount: Scalars['Int']['output'];
};

export type StoreShippingOptionType = {
  __typename?: 'StoreShippingOptionType';
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  isActive: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
  price: Scalars['Float']['output'];
  providerId?: Maybe<Scalars['String']['output']>;
  sortOrder: Scalars['Int']['output'];
  storeId: Scalars['String']['output'];
};

export type StoreShippingSelectionInput = {
  shippingOptionId: Scalars['String']['input'];
  storeId: Scalars['String']['input'];
};

export type StoreType = {
  __typename?: 'StoreType';
  bannerUrl?: Maybe<Scalars['String']['output']>;
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  logoUrl?: Maybe<Scalars['String']['output']>;
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  status: Scalars['String']['output'];
};

/** Why the storefront is closed for visitors */
export enum StorefrontMaintenanceReason {
  Maintenance = 'MAINTENANCE',
  NotReady = 'NOT_READY',
  Other = 'OTHER',
  SystemUpdate = 'SYSTEM_UPDATE',
}

export type StorefrontMaintenanceType = {
  __typename?: 'StorefrontMaintenanceType';
  customMessage?: Maybe<Scalars['String']['output']>;
  enabled: Scalars['Boolean']['output'];
  reason?: Maybe<Scalars['String']['output']>;
  untilAt?: Maybe<Scalars['String']['output']>;
};

export type SubmitStoreReactivationRequestInput = {
  content: Scalars['String']['input'];
  mediaUrls?: InputMaybe<Array<Scalars['String']['input']>>;
  storeId: Scalars['String']['input'];
  title: Scalars['String']['input'];
};

export type SubmitStoreRequestInput = {
  address?: InputMaybe<Scalars['String']['input']>;
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  contactPhone?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  logoUrl?: InputMaybe<Scalars['String']['input']>;
  storeName: Scalars['String']['input'];
};

export type Subscription = {
  __typename?: 'Subscription';
  dashboardActivity: DashboardActivityType;
  paymentStatusUpdated: PaymentType;
};

export type SubscriptionPaymentStatusUpdatedArgs = {
  guestPayToken?: InputMaybe<Scalars['String']['input']>;
  orderId?: InputMaybe<Scalars['String']['input']>;
  paymentId?: InputMaybe<Scalars['String']['input']>;
};

export type SwitchPortalInput = {
  portal: Scalars['String']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
};

export type SwitchStoreInput = {
  storeId: Scalars['String']['input'];
};

export type SyncProductVariantItemInput = {
  /** JSON object of variant options (e.g. {"color":"red","size":"M"}) */
  attributes: Scalars['String']['input'];
  barcode?: InputMaybe<Scalars['String']['input']>;
  compareAtPrice?: InputMaybe<Scalars['Float']['input']>;
  id?: InputMaybe<Scalars['String']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  priceModifier?: InputMaybe<Scalars['Float']['input']>;
  sku: Scalars['String']['input'];
  stockQuantity: Scalars['Int']['input'];
};

export type TagType = {
  __typename?: 'TagType';
  approvalStatus: Scalars['String']['output'];
  createdAt: Scalars['DateTime']['output'];
  createdBy: Scalars['String']['output'];
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
  updatedAt: Scalars['DateTime']['output'];
};

export type TaxonomyDeleteImpactProductType = {
  __typename?: 'TaxonomyDeleteImpactProductType';
  id: Scalars['String']['output'];
  name: Scalars['String']['output'];
  slug: Scalars['String']['output'];
};

export type TaxonomyDeleteImpactType = {
  __typename?: 'TaxonomyDeleteImpactType';
  productCount: Scalars['Int']['output'];
  products: Array<TaxonomyDeleteImpactProductType>;
};

export type TopProductType = {
  __typename?: 'TopProductType';
  name: Scalars['String']['output'];
  productId: Scalars['String']['output'];
  revenue: Scalars['Float']['output'];
  unitsSold: Scalars['Int']['output'];
};

export type TopStoreType = {
  __typename?: 'TopStoreType';
  orderCount: Scalars['Int']['output'];
  revenue: Scalars['Float']['output'];
  storeId: Scalars['String']['output'];
  storeName: Scalars['String']['output'];
};

export type TriggerPayoutInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  storeId: Scalars['String']['input'];
};

export type UpdateAddressInput = {
  addressLine1?: InputMaybe<Scalars['String']['input']>;
  addressLine2?: InputMaybe<Scalars['String']['input']>;
  amphoe?: InputMaybe<Scalars['String']['input']>;
  city?: InputMaybe<Scalars['String']['input']>;
  isDefault?: InputMaybe<Scalars['Boolean']['input']>;
  label?: InputMaybe<Scalars['String']['input']>;
  postalCode?: InputMaybe<Scalars['String']['input']>;
  province?: InputMaybe<Scalars['String']['input']>;
  recipientName?: InputMaybe<Scalars['String']['input']>;
  recipientPhone?: InputMaybe<Scalars['String']['input']>;
  tumbon?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateBankTransferDetailsInput = {
  accountName: Scalars['String']['input'];
  accountNumber: Scalars['String']['input'];
  bankName: Scalars['String']['input'];
  branchName?: InputMaybe<Scalars['String']['input']>;
  enabled: Scalars['Boolean']['input'];
};

export type UpdateBlogPostInput = {
  bodyMarkdown?: InputMaybe<Scalars['String']['input']>;
  coverImageUrl?: InputMaybe<Scalars['String']['input']>;
  customJsonLd?: InputMaybe<Scalars['String']['input']>;
  excerpt?: InputMaybe<Scalars['String']['input']>;
  faqs?: InputMaybe<Array<BlogFaqInput>>;
  relatedLinkRefs?: InputMaybe<Array<BlogRelatedLinkInput>>;
  seoDescription?: InputMaybe<Scalars['String']['input']>;
  seoTitle?: InputMaybe<Scalars['String']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<BlogPostStatus>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateBrandInput = {
  brandId: Scalars['String']['input'];
  name: Scalars['String']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateCartItemInput = {
  itemId: Scalars['String']['input'];
  quantity: Scalars['Int']['input'];
  sessionId?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateCategoryInput = {
  categoryId: Scalars['String']['input'];
  name: Scalars['String']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateCustomerAsAdminInput = {
  dateOfBirth?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  fullName?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
  phone?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateEmailContainerInput = {
  htmlShell?: InputMaybe<Scalars['String']['input']>;
  isDefault?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateEmailContentTemplateInput = {
  bodyHtml?: InputMaybe<Scalars['String']['input']>;
  containerId?: InputMaybe<Scalars['ID']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  subjectTemplate?: InputMaybe<Scalars['String']['input']>;
  textTemplate?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateLoginPageImagesInput = {
  altText?: InputMaybe<Scalars['String']['input']>;
  desktopImageUrl: Scalars['String']['input'];
  mobileImageUrl?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMarketingEmailAutomationInput = {
  bodyHtml?: InputMaybe<Scalars['String']['input']>;
  delayMinutes?: InputMaybe<Scalars['Int']['input']>;
  enabled?: InputMaybe<Scalars['Boolean']['input']>;
  previewText?: InputMaybe<Scalars['String']['input']>;
  subject?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMarketingEmailCampaignInput = {
  audience?: InputMaybe<MarketingCampaignAudience>;
  bodyHtml?: InputMaybe<Scalars['String']['input']>;
  manualCustomerIds?: InputMaybe<Array<Scalars['String']['input']>>;
  name?: InputMaybe<Scalars['String']['input']>;
  previewText?: InputMaybe<Scalars['String']['input']>;
  segmentId?: InputMaybe<Scalars['String']['input']>;
  subject?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMarketingEmailSegmentInput = {
  filter?: InputMaybe<MarketingSegmentFilterInput>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateMarketingEmailTemplateInput = {
  bodyHtml?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  previewText?: InputMaybe<Scalars['String']['input']>;
  subjectTemplate?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateOrderShippingAddressAsAdminInput = {
  addressLine1: Scalars['String']['input'];
  addressLine2?: InputMaybe<Scalars['String']['input']>;
  amphoe: Scalars['String']['input'];
  fullName: Scalars['String']['input'];
  orderId: Scalars['String']['input'];
  phone: Scalars['String']['input'];
  postalCode: Scalars['String']['input'];
  province: Scalars['String']['input'];
  tumbon?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateOrderStatusInput = {
  fulfillmentProvider?: InputMaybe<Scalars['String']['input']>;
  orderId: Scalars['String']['input'];
  status: Scalars['String']['input'];
  trackingNumber?: InputMaybe<Scalars['String']['input']>;
  trackingUrl?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePetTypeInput = {
  name: Scalars['String']['input'];
  petTypeId: Scalars['String']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePlatformAdInput = {
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  id: Scalars['String']['input'];
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  linkUrl?: InputMaybe<Scalars['String']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePlatformBannerInput = {
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  id: Scalars['String']['input'];
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  linkUrl?: InputMaybe<Scalars['String']['input']>;
  mobileImageUrl?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  title?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePlatformSponsorInput = {
  endsAt?: InputMaybe<Scalars['DateTime']['input']>;
  id: Scalars['String']['input'];
  imageUrl?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  linkUrl?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
};

export type UpdateProductImageInput = {
  altText?: InputMaybe<Scalars['String']['input']>;
  isThumbnail?: InputMaybe<Scalars['Boolean']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateProductInput = {
  basePrice?: InputMaybe<Scalars['Float']['input']>;
  brandId?: InputMaybe<Scalars['String']['input']>;
  category?: InputMaybe<Scalars['String']['input']>;
  categoryId?: InputMaybe<Scalars['String']['input']>;
  compareAtPrice?: InputMaybe<Scalars['Float']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  expiryDate?: InputMaybe<Scalars['String']['input']>;
  listingKind?: InputMaybe<ProductListingKind>;
  name?: InputMaybe<Scalars['String']['input']>;
  petTypeId?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
  tagIds?: InputMaybe<Array<Scalars['String']['input']>>;
  tags?: InputMaybe<Array<Scalars['String']['input']>>;
  warning?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateProductVariantInput = {
  /** JSON object of variant attributes (e.g. {"size":"M","color":"Red"}) */
  attributes?: InputMaybe<Scalars['String']['input']>;
  barcode?: InputMaybe<Scalars['String']['input']>;
  compareAtPrice?: InputMaybe<Scalars['Float']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  priceModifier?: InputMaybe<Scalars['Float']['input']>;
  sku?: InputMaybe<Scalars['String']['input']>;
  stockQuantity?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateProfileInput = {
  dateOfBirth?: InputMaybe<Scalars['String']['input']>;
  email?: InputMaybe<Scalars['String']['input']>;
  fullName?: InputMaybe<Scalars['String']['input']>;
  marketingEmailOptIn?: InputMaybe<Scalars['Boolean']['input']>;
  profilePhotoUrl?: InputMaybe<Scalars['String']['input']>;
};

export type UpdatePromotionInput = {
  autoApply?: InputMaybe<Scalars['Boolean']['input']>;
  code?: InputMaybe<Scalars['String']['input']>;
  conditions?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  discountValue?: InputMaybe<Scalars['Float']['input']>;
  expiresAt?: InputMaybe<Scalars['DateTime']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  maxDiscountAmount?: InputMaybe<Scalars['Float']['input']>;
  minPurchaseAmount?: InputMaybe<Scalars['Float']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  priority?: InputMaybe<Scalars['Int']['input']>;
  showInPromotionList?: InputMaybe<Scalars['Boolean']['input']>;
  startsAt?: InputMaybe<Scalars['DateTime']['input']>;
  type?: InputMaybe<Scalars['String']['input']>;
  usageLimit?: InputMaybe<Scalars['Int']['input']>;
  usagePerCustomer?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateReviewReplyInput = {
  body: Scalars['String']['input'];
  replyId: Scalars['String']['input'];
};

export type UpdateSaleCampaignInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  expiresAt?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  items?: InputMaybe<Array<SaleCampaignItemInput>>;
  name?: InputMaybe<Scalars['String']['input']>;
  priority?: InputMaybe<Scalars['Int']['input']>;
  startsAt?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateSearchKeywordRuleInput = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  keyword?: InputMaybe<Scalars['String']['input']>;
  matchTerms?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateSearchRankingWeightsInput = {
  averageRating?: InputMaybe<Scalars['Float']['input']>;
  personalizationCap?: InputMaybe<Scalars['Float']['input']>;
  prefixBoost?: InputMaybe<Scalars['Float']['input']>;
  reviewCount?: InputMaybe<Scalars['Float']['input']>;
  rrfK?: InputMaybe<Scalars['Int']['input']>;
  soldCount?: InputMaybe<Scalars['Float']['input']>;
  text?: InputMaybe<Scalars['Float']['input']>;
  trigramFallbackThreshold?: InputMaybe<Scalars['Int']['input']>;
  trigramMinSimilarity?: InputMaybe<Scalars['Float']['input']>;
};

export type UpdateSearchSynonymInput = {
  expansion?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  terms?: InputMaybe<Array<Scalars['String']['input']>>;
};

export type UpdateShippingOptionInput = {
  description?: InputMaybe<Scalars['String']['input']>;
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  price?: InputMaybe<Scalars['Float']['input']>;
  providerId?: InputMaybe<Scalars['String']['input']>;
  sortOrder?: InputMaybe<Scalars['Int']['input']>;
};

export type UpdateShippingProviderInput = {
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateStoreAsAdminInput = {
  address?: InputMaybe<Scalars['String']['input']>;
  bannerUrl?: InputMaybe<Scalars['String']['input']>;
  commissionRate?: InputMaybe<Scalars['Int']['input']>;
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  contactPhone?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
  logoUrl?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
  ownerId?: InputMaybe<Scalars['String']['input']>;
  slug?: InputMaybe<Scalars['String']['input']>;
  status?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateStoreMemberRoleInput = {
  memberId: Scalars['String']['input'];
  role?: InputMaybe<Scalars['String']['input']>;
  storeRoleId?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateStorePayoutInput = {
  bankAccountName?: InputMaybe<Scalars['String']['input']>;
  bankAccountNumber?: InputMaybe<Scalars['String']['input']>;
  bankCode?: InputMaybe<Scalars['String']['input']>;
  bankName?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateStoreSettingsInput = {
  address?: InputMaybe<Scalars['String']['input']>;
  bannerUrl?: InputMaybe<Scalars['String']['input']>;
  contactEmail?: InputMaybe<Scalars['String']['input']>;
  contactPhone?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  logoUrl?: InputMaybe<Scalars['String']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateStorefrontMaintenanceInput = {
  customMessage?: InputMaybe<Scalars['String']['input']>;
  enabled: Scalars['Boolean']['input'];
  reason?: InputMaybe<StorefrontMaintenanceReason>;
  untilAt?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateTagInput = {
  name: Scalars['String']['input'];
  slug?: InputMaybe<Scalars['String']['input']>;
  tagId: Scalars['String']['input'];
};

export type UpdateUserProfileInput = {
  fullName?: InputMaybe<Scalars['String']['input']>;
  profilePhotoUrl?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateVendorAsAdminInput = {
  email?: InputMaybe<Scalars['String']['input']>;
  fullName?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['String']['input'];
  isActive?: InputMaybe<Scalars['Boolean']['input']>;
};

export type UploadResultType = {
  __typename?: 'UploadResultType';
  key: Scalars['String']['output'];
  url: Scalars['String']['output'];
};

export type UpsertIamRoleInput = {
  name: Scalars['String']['input'];
  permissionIds: Array<Scalars['String']['input']>;
};

export type UserProfile = {
  __typename?: 'UserProfile';
  availablePortals: Array<Scalars['String']['output']>;
  email: Scalars['String']['output'];
  emailVerified: Scalars['Boolean']['output'];
  fullName: Scalars['String']['output'];
  id: Scalars['String']['output'];
  profilePhotoUrl?: Maybe<Scalars['String']['output']>;
  role: Scalars['String']['output'];
  storeId?: Maybe<Scalars['String']['output']>;
};

export type ValidatePromotionInput = {
  code: Scalars['String']['input'];
  guestPhone?: InputMaybe<Scalars['String']['input']>;
  lines?: InputMaybe<Array<ValidatePromotionLineInput>>;
  shippingFee?: InputMaybe<Scalars['Float']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
  subtotal: Scalars['Float']['input'];
};

export type ValidatePromotionLineInput = {
  productId: Scalars['String']['input'];
  quantity: Scalars['Int']['input'];
  storeId?: InputMaybe<Scalars['String']['input']>;
  unitPrice: Scalars['Float']['input'];
  variantId?: InputMaybe<Scalars['String']['input']>;
};

export type ValidatePromotionsInput = {
  lines?: InputMaybe<Array<ValidatePromotionLineInput>>;
  promotions: Array<ValidatePromotionsTargetInput>;
  shippingFee?: InputMaybe<Scalars['Float']['input']>;
  storeId?: InputMaybe<Scalars['String']['input']>;
  subtotal: Scalars['Float']['input'];
};

export type ValidatePromotionsResult = {
  __typename?: 'ValidatePromotionsResult';
  items: Array<PromotionEligibilityResult>;
};

export type ValidatePromotionsTargetInput = {
  code?: InputMaybe<Scalars['String']['input']>;
  id?: InputMaybe<Scalars['String']['input']>;
};

export enum VariantRemovalBlockReason {
  HasOpenCarts = 'HAS_OPEN_CARTS',
  HasOrders = 'HAS_ORDERS',
}

export enum VariantRemovalDisposition {
  ClearCartAndDelete = 'CLEAR_CART_AND_DELETE',
  Delete = 'DELETE',
  Retire = 'RETIRE',
}

export type VendorAuthPayload = {
  __typename?: 'VendorAuthPayload';
  tokens: AuthTokens;
  user: UserProfile;
};

export type VendorCustomerConnection = {
  __typename?: 'VendorCustomerConnection';
  items: Array<VendorCustomerType>;
  pagination: PaginationMeta;
};

export type VendorCustomerDetailType = {
  __typename?: 'VendorCustomerDetailType';
  createdAt: Scalars['DateTime']['output'];
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  insights: VendorCustomerStoreInsightsType;
  isGuest: Scalars['Boolean']['output'];
  isVerified: Scalars['Boolean']['output'];
  lastLoginAt?: Maybe<Scalars['DateTime']['output']>;
  phone: Scalars['String']['output'];
};

export type VendorCustomerFavoriteProductSummary = {
  __typename?: 'VendorCustomerFavoriteProductSummary';
  createdAt: Scalars['DateTime']['output'];
  productName: Scalars['String']['output'];
};

export type VendorCustomerStoreInsightsType = {
  __typename?: 'VendorCustomerStoreInsightsType';
  averageOrderValue: Scalars['Float']['output'];
  favoriteCount: Scalars['Int']['output'];
  favoriteProducts: Array<VendorCustomerFavoriteProductSummary>;
  lastOrderAt?: Maybe<Scalars['DateTime']['output']>;
  orderCount: Scalars['Int']['output'];
  recentOrders: Array<AdminCustomerRecentOrder>;
  recentReviews: Array<VendorCustomerStoreReviewSummary>;
  reviewCount: Scalars['Int']['output'];
  totalSpent: Scalars['Float']['output'];
};

export type VendorCustomerStoreReviewSummary = {
  __typename?: 'VendorCustomerStoreReviewSummary';
  comment?: Maybe<Scalars['String']['output']>;
  createdAt: Scalars['DateTime']['output'];
  id: Scalars['String']['output'];
  productName: Scalars['String']['output'];
  rating: Scalars['Int']['output'];
};

export type VendorCustomerType = {
  __typename?: 'VendorCustomerType';
  createdAt: Scalars['DateTime']['output'];
  email?: Maybe<Scalars['String']['output']>;
  fullName?: Maybe<Scalars['String']['output']>;
  id: Scalars['String']['output'];
  isGuest: Scalars['Boolean']['output'];
  isVerified: Scalars['Boolean']['output'];
  lastLoginAt?: Maybe<Scalars['DateTime']['output']>;
  phone: Scalars['String']['output'];
};

export type VendorInvitationPreviewType = {
  __typename?: 'VendorInvitationPreviewType';
  email: Scalars['String']['output'];
  expiresAt: Scalars['String']['output'];
  status: Scalars['String']['output'];
  userExists: Scalars['Boolean']['output'];
};

export type VendorInvitationType = {
  __typename?: 'VendorInvitationType';
  email: Scalars['String']['output'];
  expiresAt: Scalars['String']['output'];
  id: Scalars['String']['output'];
  status: Scalars['String']['output'];
  token: Scalars['String']['output'];
};

export type VendorLoginInput = {
  email: Scalars['String']['input'];
  password: Scalars['String']['input'];
};

export type VendorOrderConnection = {
  __typename?: 'VendorOrderConnection';
  actionableCount: Scalars['Int']['output'];
  items: Array<OrderType>;
  pagination: PaginationMeta;
};

export enum VendorOrderQueueFilter {
  Action = 'ACTION',
  All = 'ALL',
}

export type VendorPublishableProductIdsType = {
  __typename?: 'VendorPublishableProductIdsType';
  ids: Array<Scalars['String']['output']>;
  total: Scalars['Int']['output'];
};

export type VendorStoreType = {
  __typename?: 'VendorStoreType';
  membershipRole: Scalars['String']['output'];
  store: StoreType;
};

export type VerifyCustomerOtpInput = {
  code: Scalars['String']['input'];
  phone: Scalars['String']['input'];
  sessionId?: InputMaybe<Scalars['String']['input']>;
};

export type VerifyEmailInput = {
  token: Scalars['String']['input'];
};
