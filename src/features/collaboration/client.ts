/** Browser-safe collaboration entrypoint. */
export {
  CONTRIBUTABLE_DOMAINS,
  DOMAIN_DESCRIPTORS,
  KNOWLEDGE_DOMAINS,
  domainLabel,
  isContributableDomain,
  isKnowledgeDomain,
  type DomainDescriptor,
  type KnowledgeDomain,
} from './domains';

export {
  COMMENT_MAX_LENGTH,
  COMMENT_TARGET,
  extractMentions,
  toHandle,
  type CommentRecord,
  type CommentTarget,
  type CommentThread,
  type OrgPerson,
} from './comment-model';
