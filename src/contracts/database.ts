// GENERATED FILE - do not edit by hand.
// Source: Supabase generate_typescript_types (project lhpwdandqrebncxablhe),
// regenerated 2026-08-01 against the live schema through migration 0006.
// Filtered to the er_* tables and functions that belong to Handover; the
// shared Supabase project also hosts unrelated tables from other projects.
// Regenerate with the Supabase CLI/MCP after any migration. Do not hand-edit.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      er_addback: {
        Row: {
          advisor_amount: number | null
          advisor_status: string
          amount: number
          buyer_defensibility: string
          category: string
          created_at: string
          description: string
          evidence_document_id: string | null
          evidence_grade: string
          financial_period_id: string | null
          id: string
          notes: string | null
          org_id: string
          recurring: boolean
          updated_at: string
        }
        Insert: {
          advisor_amount?: number | null
          advisor_status?: string
          amount: number
          buyer_defensibility: string
          category: string
          created_at?: string
          description: string
          evidence_document_id?: string | null
          evidence_grade: string
          financial_period_id?: string | null
          id?: string
          notes?: string | null
          org_id: string
          recurring?: boolean
          updated_at?: string
        }
        Update: {
          advisor_amount?: number | null
          advisor_status?: string
          amount?: number
          buyer_defensibility?: string
          category?: string
          created_at?: string
          description?: string
          evidence_document_id?: string | null
          evidence_grade?: string
          financial_period_id?: string | null
          id?: string
          notes?: string | null
          org_id?: string
          recurring?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_addback_org_id_evidence_document_id_fkey"
            columns: ["org_id", "evidence_document_id"]
            isOneToOne: false
            referencedRelation: "er_document"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_addback_org_id_financial_period_id_fkey"
            columns: ["org_id", "financial_period_id"]
            isOneToOne: false
            referencedRelation: "er_financial_period"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_addback_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_advisor_link: {
        Row: {
          access_level: string
          advisor_org_id: string
          created_at: string
          created_by: string | null
          id: string
          org_id: string
          revoked_at: string | null
          status: string
        }
        Insert: {
          access_level?: string
          advisor_org_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          org_id: string
          revoked_at?: string | null
          status?: string
        }
        Update: {
          access_level?: string
          advisor_org_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          org_id?: string
          revoked_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_advisor_link_advisor_org_id_fkey"
            columns: ["advisor_org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_advisor_link_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_ai_call: {
        Row: {
          cost_usd: number | null
          created_at: string
          error_code: string | null
          id: string
          input_tokens: number | null
          latency_ms: number | null
          model: string
          org_id: string
          output_tokens: number | null
          provider: string
          purpose: string
          request_id: string | null
          session_id: string | null
          status: string
        }
        Insert: {
          cost_usd?: number | null
          created_at?: string
          error_code?: string | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model: string
          org_id: string
          output_tokens?: number | null
          provider: string
          purpose: string
          request_id?: string | null
          session_id?: string | null
          status: string
        }
        Update: {
          cost_usd?: number | null
          created_at?: string
          error_code?: string | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model?: string
          org_id?: string
          output_tokens?: number | null
          provider?: string
          purpose?: string
          request_id?: string | null
          session_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_ai_call_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_ai_call_org_id_session_id_fkey"
            columns: ["org_id", "session_id"]
            isOneToOne: false
            referencedRelation: "er_session"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_artifact: {
        Row: {
          artifact_type: string
          created_at: string
          created_by: string | null
          disclosure_stage: string
          id: string
          org_id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          artifact_type: string
          created_at?: string
          created_by?: string | null
          disclosure_stage?: string
          id?: string
          org_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          artifact_type?: string
          created_at?: string
          created_by?: string | null
          disclosure_stage?: string
          id?: string
          org_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_artifact_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_artifact_section: {
        Row: {
          approval_state: string
          artifact_version_id: string
          content_markdown: string
          id: string
          org_id: string
          position: number
          provenance: Json
          section_key: string
          title: string
          updated_at: string
        }
        Insert: {
          approval_state?: string
          artifact_version_id: string
          content_markdown: string
          id?: string
          org_id: string
          position: number
          provenance?: Json
          section_key: string
          title: string
          updated_at?: string
        }
        Update: {
          approval_state?: string
          artifact_version_id?: string
          content_markdown?: string
          id?: string
          org_id?: string
          position?: number
          provenance?: Json
          section_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_artifact_section_org_id_artifact_version_id_fkey"
            columns: ["org_id", "artifact_version_id"]
            isOneToOne: false
            referencedRelation: "er_artifact_version"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_artifact_section_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_artifact_version: {
        Row: {
          artifact_id: string
          changelog: string | null
          created_at: string
          created_by: string | null
          id: string
          org_id: string
          projection_versions: Json
          review_state: string
          snapshot_id: string | null
          version: number
        }
        Insert: {
          artifact_id: string
          changelog?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          org_id: string
          projection_versions?: Json
          review_state?: string
          snapshot_id?: string | null
          version: number
        }
        Update: {
          artifact_id?: string
          changelog?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          org_id?: string
          projection_versions?: Json
          review_state?: string
          snapshot_id?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "er_artifact_version_org_id_artifact_id_fkey"
            columns: ["org_id", "artifact_id"]
            isOneToOne: false
            referencedRelation: "er_artifact"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_artifact_version_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_artifact_version_org_id_snapshot_id_fkey"
            columns: ["org_id", "snapshot_id"]
            isOneToOne: false
            referencedRelation: "er_snapshot"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_comment: {
        Row: {
          author_user_id: string | null
          body: string
          created_at: string
          id: string
          org_id: string
          parent_comment_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          target_id: string
          target_type: string
          updated_at: string
        }
        Insert: {
          author_user_id?: string | null
          body: string
          created_at?: string
          id?: string
          org_id: string
          parent_comment_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          target_id: string
          target_type: string
          updated_at?: string
        }
        Update: {
          author_user_id?: string | null
          body?: string
          created_at?: string
          id?: string
          org_id?: string
          parent_comment_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          target_id?: string
          target_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_comment_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_comment_org_id_parent_comment_id_fkey"
            columns: ["org_id", "parent_comment_id"]
            isOneToOne: false
            referencedRelation: "er_comment"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_conflict: {
        Row: {
          conflicting_observation_id: string
          created_at: string
          current_fact_id: string | null
          current_value: Json | null
          entity_id: string
          fact_definition_id: string
          id: string
          org_id: string
          proposed_value: Json
          resolution_fact_id: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
        }
        Insert: {
          conflicting_observation_id: string
          created_at?: string
          current_fact_id?: string | null
          current_value?: Json | null
          entity_id: string
          fact_definition_id: string
          id?: string
          org_id: string
          proposed_value: Json
          resolution_fact_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Update: {
          conflicting_observation_id?: string
          created_at?: string
          current_fact_id?: string | null
          current_value?: Json | null
          entity_id?: string
          fact_definition_id?: string
          id?: string
          org_id?: string
          proposed_value?: Json
          resolution_fact_id?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_conflict_fact_definition_id_fkey"
            columns: ["fact_definition_id"]
            isOneToOne: false
            referencedRelation: "er_fact_definition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_conflict_org_id_conflicting_observation_id_fkey"
            columns: ["org_id", "conflicting_observation_id"]
            isOneToOne: false
            referencedRelation: "er_observation"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_conflict_org_id_current_fact_id_fkey"
            columns: ["org_id", "current_fact_id"]
            isOneToOne: false
            referencedRelation: "er_fact"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_conflict_org_id_entity_id_fkey"
            columns: ["org_id", "entity_id"]
            isOneToOne: false
            referencedRelation: "er_entity"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_conflict_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_conflict_org_id_resolution_fact_id_fkey"
            columns: ["org_id", "resolution_fact_id"]
            isOneToOne: false
            referencedRelation: "er_fact"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_coverage_requirement: {
        Row: {
          active: boolean
          applicability_rule: Json
          arc: string
          buyer_reason: string | null
          created_at: string
          deprecated_at: string | null
          domain: string
          entity_type: string
          fact_definition_id: string
          id: string
          importance: number
          intent_key: string
          label: string
          minimum_evidence_grade: string
          question_prompt: string
          required_fact_keys: string[]
          superseded_by: string | null
          taxonomy_version: string
        }
        Insert: {
          active?: boolean
          applicability_rule?: Json
          arc: string
          buyer_reason?: string | null
          created_at?: string
          deprecated_at?: string | null
          domain: string
          entity_type?: string
          fact_definition_id: string
          id?: string
          importance?: number
          intent_key: string
          label: string
          minimum_evidence_grade?: string
          question_prompt: string
          required_fact_keys?: string[]
          superseded_by?: string | null
          taxonomy_version?: string
        }
        Update: {
          active?: boolean
          applicability_rule?: Json
          arc?: string
          buyer_reason?: string | null
          created_at?: string
          deprecated_at?: string | null
          domain?: string
          entity_type?: string
          fact_definition_id?: string
          id?: string
          importance?: number
          intent_key?: string
          label?: string
          minimum_evidence_grade?: string
          question_prompt?: string
          required_fact_keys?: string[]
          superseded_by?: string | null
          taxonomy_version?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_coverage_requirement_fact_definition_id_fkey"
            columns: ["fact_definition_id"]
            isOneToOne: false
            referencedRelation: "er_fact_definition"
            referencedColumns: ["id"]
          },
        ]
      }
      er_debt_item: {
        Row: {
          balance: number
          created_at: string
          debt_type: string
          id: string
          interest_rate: number | null
          lender: string
          lien_on: string | null
          maturity_date: string | null
          monthly_payment: number | null
          notes: string | null
          org_id: string
          payoff_at_close: boolean
          updated_at: string
        }
        Insert: {
          balance: number
          created_at?: string
          debt_type: string
          id?: string
          interest_rate?: number | null
          lender: string
          lien_on?: string | null
          maturity_date?: string | null
          monthly_payment?: number | null
          notes?: string | null
          org_id: string
          payoff_at_close?: boolean
          updated_at?: string
        }
        Update: {
          balance?: number
          created_at?: string
          debt_type?: string
          id?: string
          interest_rate?: number | null
          lender?: string
          lien_on?: string | null
          maturity_date?: string | null
          monthly_payment?: number | null
          notes?: string | null
          org_id?: string
          payoff_at_close?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_debt_item_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_document: {
        Row: {
          checksum: string | null
          created_at: string
          created_by: string | null
          disclosure_stage: string
          document_type: string
          external_url: string | null
          id: string
          metadata: Json
          mime_type: string | null
          name: string
          org_id: string
          size_bytes: number | null
          status: string
          updated_at: string
        }
        Insert: {
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          disclosure_stage?: string
          document_type: string
          external_url?: string | null
          id?: string
          metadata?: Json
          mime_type?: string | null
          name: string
          org_id: string
          size_bytes?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          checksum?: string | null
          created_at?: string
          created_by?: string | null
          disclosure_stage?: string
          document_type?: string
          external_url?: string | null
          id?: string
          metadata?: Json
          mime_type?: string | null
          name?: string
          org_id?: string
          size_bytes?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_document_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_entity: {
        Row: {
          active: boolean
          attributes: Json
          created_at: string
          entity_type: string
          external_key: string | null
          id: string
          name: string
          org_id: string
          parent_id: string | null
          updated_at: string
        }
        Insert: {
          active?: boolean
          attributes?: Json
          created_at?: string
          entity_type: string
          external_key?: string | null
          id?: string
          name: string
          org_id: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          attributes?: Json
          created_at?: string
          entity_type?: string
          external_key?: string | null
          id?: string
          name?: string
          org_id?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_entity_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_entity_org_id_parent_id_fkey"
            columns: ["org_id", "parent_id"]
            isOneToOne: false
            referencedRelation: "er_entity"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_event: {
        Row: {
          actor_user_id: string | null
          event_type: string
          id: string
          occurred_at: string
          org_id: string
          payload: Json
          subject_id: string | null
          subject_type: string | null
        }
        Insert: {
          actor_user_id?: string | null
          event_type: string
          id?: string
          occurred_at?: string
          org_id: string
          payload?: Json
          subject_id?: string | null
          subject_type?: string | null
        }
        Update: {
          actor_user_id?: string | null
          event_type?: string
          id?: string
          occurred_at?: string
          org_id?: string
          payload?: Json
          subject_id?: string | null
          subject_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "er_event_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_evidence: {
        Row: {
          captured_at: string
          excerpt: string | null
          grade: string
          id: string
          metadata: Json
          observation_id: string
          org_id: string
          source_document_id: string | null
          source_message_id: string | null
          source_type: string
          source_url: string | null
        }
        Insert: {
          captured_at?: string
          excerpt?: string | null
          grade: string
          id?: string
          metadata?: Json
          observation_id: string
          org_id: string
          source_document_id?: string | null
          source_message_id?: string | null
          source_type: string
          source_url?: string | null
        }
        Update: {
          captured_at?: string
          excerpt?: string | null
          grade?: string
          id?: string
          metadata?: Json
          observation_id?: string
          org_id?: string
          source_document_id?: string | null
          source_message_id?: string | null
          source_type?: string
          source_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "er_evidence_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_evidence_org_id_observation_id_fkey"
            columns: ["org_id", "observation_id"]
            isOneToOne: false
            referencedRelation: "er_observation"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_evidence_org_id_source_document_id_fkey"
            columns: ["org_id", "source_document_id"]
            isOneToOne: false
            referencedRelation: "er_document"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_evidence_org_id_source_message_id_fkey"
            columns: ["org_id", "source_message_id"]
            isOneToOne: false
            referencedRelation: "er_message"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_fact: {
        Row: {
          as_of_date: string | null
          confidence: number
          created_at: string
          created_by: string | null
          derived_from_observation_id: string | null
          effective_at: string
          entity_id: string
          evidence_grade: string
          fact_definition_id: string
          id: string
          is_unknown: boolean
          org_id: string
          period_key: string
          status: string
          superseded_at: string | null
          unknown_reason: string | null
          value: Json | null
        }
        Insert: {
          as_of_date?: string | null
          confidence?: number
          created_at?: string
          created_by?: string | null
          derived_from_observation_id?: string | null
          effective_at?: string
          entity_id: string
          evidence_grade: string
          fact_definition_id: string
          id?: string
          is_unknown?: boolean
          org_id: string
          period_key?: string
          status?: string
          superseded_at?: string | null
          unknown_reason?: string | null
          value?: Json | null
        }
        Update: {
          as_of_date?: string | null
          confidence?: number
          created_at?: string
          created_by?: string | null
          derived_from_observation_id?: string | null
          effective_at?: string
          entity_id?: string
          evidence_grade?: string
          fact_definition_id?: string
          id?: string
          is_unknown?: boolean
          org_id?: string
          period_key?: string
          status?: string
          superseded_at?: string | null
          unknown_reason?: string | null
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "er_fact_fact_definition_id_fkey"
            columns: ["fact_definition_id"]
            isOneToOne: false
            referencedRelation: "er_fact_definition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_fact_org_id_derived_from_observation_id_fkey"
            columns: ["org_id", "derived_from_observation_id"]
            isOneToOne: false
            referencedRelation: "er_observation"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_fact_org_id_entity_id_fkey"
            columns: ["org_id", "entity_id"]
            isOneToOne: false
            referencedRelation: "er_entity"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_fact_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_fact_definition: {
        Row: {
          active: boolean
          buyer_reason: string | null
          cardinality: string
          created_at: string
          data_type: string
          deprecated_at: string | null
          description: string | null
          domain: string
          enum_values: Json | null
          id: string
          key: string
          label: string
          metadata: Json
          score_eligible: boolean
          sensitivity: string
          subject_entity_kind: string | null
          superseded_by: string | null
          taxonomy_version: string
          unit: string | null
          version: number
        }
        Insert: {
          active?: boolean
          buyer_reason?: string | null
          cardinality?: string
          created_at?: string
          data_type: string
          deprecated_at?: string | null
          description?: string | null
          domain: string
          enum_values?: Json | null
          id?: string
          key: string
          label: string
          metadata?: Json
          score_eligible?: boolean
          sensitivity?: string
          subject_entity_kind?: string | null
          superseded_by?: string | null
          taxonomy_version?: string
          unit?: string | null
          version?: number
        }
        Update: {
          active?: boolean
          buyer_reason?: string | null
          cardinality?: string
          created_at?: string
          data_type?: string
          deprecated_at?: string | null
          description?: string | null
          domain?: string
          enum_values?: Json | null
          id?: string
          key?: string
          label?: string
          metadata?: Json
          score_eligible?: boolean
          sensitivity?: string
          subject_entity_kind?: string | null
          superseded_by?: string | null
          taxonomy_version?: string
          unit?: string | null
          version?: number
        }
        Relationships: []
      }
      er_fact_dependency: {
        Row: {
          created_at: string
          fact_id: string
          id: string
          note: string | null
          org_id: string
          relation: string
          source_fact_id: string
        }
        Insert: {
          created_at?: string
          fact_id: string
          id?: string
          note?: string | null
          org_id: string
          relation?: string
          source_fact_id: string
        }
        Update: {
          created_at?: string
          fact_id?: string
          id?: string
          note?: string | null
          org_id?: string
          relation?: string
          source_fact_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_fact_dependency_org_id_fact_id_fkey"
            columns: ["org_id", "fact_id"]
            isOneToOne: false
            referencedRelation: "er_fact"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_fact_dependency_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_fact_dependency_org_id_source_fact_id_fkey"
            columns: ["org_id", "source_fact_id"]
            isOneToOne: false
            referencedRelation: "er_fact"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_financial_line: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          label: string
          line_key: string
          org_id: string
          period_id: string
          sort_order: number
        }
        Insert: {
          amount: number
          category: string
          created_at?: string
          id?: string
          label: string
          line_key: string
          org_id: string
          period_id: string
          sort_order?: number
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          label?: string
          line_key?: string
          org_id?: string
          period_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "er_financial_line_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_financial_line_org_id_period_id_fkey"
            columns: ["org_id", "period_id"]
            isOneToOne: false
            referencedRelation: "er_financial_period"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_financial_period: {
        Row: {
          basis: string
          cogs: number
          created_at: string
          depreciation_amortization: number
          id: string
          interest: number
          operating_expense: number
          org_id: string
          owner_comp: number
          period_end: string
          period_start: string
          period_type: string
          revenue: number
          source_document_id: string | null
          taxes: number
        }
        Insert: {
          basis?: string
          cogs?: number
          created_at?: string
          depreciation_amortization?: number
          id?: string
          interest?: number
          operating_expense?: number
          org_id: string
          owner_comp?: number
          period_end: string
          period_start: string
          period_type: string
          revenue: number
          source_document_id?: string | null
          taxes?: number
        }
        Update: {
          basis?: string
          cogs?: number
          created_at?: string
          depreciation_amortization?: number
          id?: string
          interest?: number
          operating_expense?: number
          org_id?: string
          owner_comp?: number
          period_end?: string
          period_start?: string
          period_type?: string
          revenue?: number
          source_document_id?: string | null
          taxes?: number
        }
        Relationships: [
          {
            foreignKeyName: "er_financial_period_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_financial_period_org_id_source_document_id_fkey"
            columns: ["org_id", "source_document_id"]
            isOneToOne: false
            referencedRelation: "er_document"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_invite: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          org_id: string
          role: string
          status: string
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by: string
          org_id: string
          role: string
          status?: string
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          org_id?: string
          role?: string
          status?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_invite_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_member: {
        Row: {
          created_at: string
          display_name: string | null
          org_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          org_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          org_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_member_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_message: {
        Row: {
          client_message_id: string
          content: string
          created_at: string
          id: string
          metadata: Json
          org_id: string
          role: string
          session_id: string
          status: string
        }
        Insert: {
          client_message_id: string
          content: string
          created_at?: string
          id?: string
          metadata?: Json
          org_id: string
          role: string
          session_id: string
          status?: string
        }
        Update: {
          client_message_id?: string
          content?: string
          created_at?: string
          id?: string
          metadata?: Json
          org_id?: string
          role?: string
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_message_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_message_org_id_session_id_fkey"
            columns: ["org_id", "session_id"]
            isOneToOne: false
            referencedRelation: "er_session"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_observation: {
        Row: {
          confidence: number
          created_at: string
          created_by: string | null
          entity_id: string
          evidence_grade: string
          fact_definition_id: string | null
          freeform_key: string | null
          id: string
          observed_at: string
          org_id: string
          quote: string | null
          session_id: string | null
          source_document_id: string | null
          source_message_id: string | null
          status: string
          value: Json
        }
        Insert: {
          confidence?: number
          created_at?: string
          created_by?: string | null
          entity_id: string
          evidence_grade: string
          fact_definition_id?: string | null
          freeform_key?: string | null
          id?: string
          observed_at?: string
          org_id: string
          quote?: string | null
          session_id?: string | null
          source_document_id?: string | null
          source_message_id?: string | null
          status?: string
          value: Json
        }
        Update: {
          confidence?: number
          created_at?: string
          created_by?: string | null
          entity_id?: string
          evidence_grade?: string
          fact_definition_id?: string | null
          freeform_key?: string | null
          id?: string
          observed_at?: string
          org_id?: string
          quote?: string | null
          session_id?: string | null
          source_document_id?: string | null
          source_message_id?: string | null
          status?: string
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "er_observation_fact_definition_id_fkey"
            columns: ["fact_definition_id"]
            isOneToOne: false
            referencedRelation: "er_fact_definition"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_observation_org_id_entity_id_fkey"
            columns: ["org_id", "entity_id"]
            isOneToOne: false
            referencedRelation: "er_entity"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_observation_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_observation_org_id_session_id_fkey"
            columns: ["org_id", "session_id"]
            isOneToOne: false
            referencedRelation: "er_session"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_observation_org_id_source_document_id_fkey"
            columns: ["org_id", "source_document_id"]
            isOneToOne: false
            referencedRelation: "er_document"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_observation_org_id_source_message_id_fkey"
            columns: ["org_id", "source_message_id"]
            isOneToOne: false
            referencedRelation: "er_message"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_org: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_demo: boolean
          kind: string
          name: string
          settings: Json
          slug: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          kind?: string
          name: string
          settings?: Json
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_demo?: boolean
          kind?: string
          name?: string
          settings?: Json
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      er_projection_result: {
        Row: {
          computed_at: string
          id: string
          missing_fact_keys: string[]
          org_id: string
          projection_key: string
          projection_version: number
          snapshot_id: string
          used_fact_ids: string[]
          value: Json
        }
        Insert: {
          computed_at?: string
          id?: string
          missing_fact_keys?: string[]
          org_id: string
          projection_key: string
          projection_version: number
          snapshot_id: string
          used_fact_ids?: string[]
          value: Json
        }
        Update: {
          computed_at?: string
          id?: string
          missing_fact_keys?: string[]
          org_id?: string
          projection_key?: string
          projection_version?: number
          snapshot_id?: string
          used_fact_ids?: string[]
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "er_projection_result_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_projection_result_org_id_snapshot_id_fkey"
            columns: ["org_id", "snapshot_id"]
            isOneToOne: false
            referencedRelation: "er_snapshot"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_question_ledger: {
        Row: {
          answered_at: string | null
          id: string
          intent_key: string
          last_asked_at: string
          org_id: string
          question_message_id: string | null
          session_id: string
          times_asked: number
        }
        Insert: {
          answered_at?: string | null
          id?: string
          intent_key: string
          last_asked_at?: string
          org_id: string
          question_message_id?: string | null
          session_id: string
          times_asked?: number
        }
        Update: {
          answered_at?: string | null
          id?: string
          intent_key?: string
          last_asked_at?: string
          org_id?: string
          question_message_id?: string | null
          session_id?: string
          times_asked?: number
        }
        Relationships: [
          {
            foreignKeyName: "er_question_ledger_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_question_ledger_org_id_question_message_id_fkey"
            columns: ["org_id", "question_message_id"]
            isOneToOne: false
            referencedRelation: "er_message"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_question_ledger_org_id_session_id_fkey"
            columns: ["org_id", "session_id"]
            isOneToOne: false
            referencedRelation: "er_session"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_requirement_state: {
        Row: {
          best_evidence_grade: string | null
          coverage: number
          entity_id: string
          id: string
          notes: string | null
          org_id: string
          requirement_id: string
          session_id: string
          status: string
          updated_at: string
        }
        Insert: {
          best_evidence_grade?: string | null
          coverage?: number
          entity_id: string
          id?: string
          notes?: string | null
          org_id: string
          requirement_id: string
          session_id: string
          status: string
          updated_at?: string
        }
        Update: {
          best_evidence_grade?: string | null
          coverage?: number
          entity_id?: string
          id?: string
          notes?: string | null
          org_id?: string
          requirement_id?: string
          session_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_requirement_state_org_id_entity_id_fkey"
            columns: ["org_id", "entity_id"]
            isOneToOne: false
            referencedRelation: "er_entity"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_requirement_state_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_requirement_state_org_id_session_id_fkey"
            columns: ["org_id", "session_id"]
            isOneToOne: false
            referencedRelation: "er_session"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_requirement_state_requirement_id_fkey"
            columns: ["requirement_id"]
            isOneToOne: false
            referencedRelation: "er_coverage_requirement"
            referencedColumns: ["id"]
          },
        ]
      }
      er_score_pillar: {
        Row: {
          id: string
          input_coverage: number
          missing_fact_keys: string[]
          org_id: string
          pillar_key: string
          points: number | null
          rationale: string
          score_run_id: string
          used_fact_ids: string[]
          weight: number
        }
        Insert: {
          id?: string
          input_coverage: number
          missing_fact_keys?: string[]
          org_id: string
          pillar_key: string
          points?: number | null
          rationale: string
          score_run_id: string
          used_fact_ids?: string[]
          weight: number
        }
        Update: {
          id?: string
          input_coverage?: number
          missing_fact_keys?: string[]
          org_id?: string
          pillar_key?: string
          points?: number | null
          rationale?: string
          score_run_id?: string
          used_fact_ids?: string[]
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "er_score_pillar_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_score_pillar_org_id_score_run_id_fkey"
            columns: ["org_id", "score_run_id"]
            isOneToOne: false
            referencedRelation: "er_score_run"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_score_run: {
        Row: {
          algorithm_version: number
          available_weight: number
          created_at: string
          evidence_completeness: number
          id: string
          is_provisional: boolean
          org_id: string
          readiness_score: number | null
          snapshot_id: string
        }
        Insert: {
          algorithm_version: number
          available_weight: number
          created_at?: string
          evidence_completeness: number
          id?: string
          is_provisional: boolean
          org_id: string
          readiness_score?: number | null
          snapshot_id: string
        }
        Update: {
          algorithm_version?: number
          available_weight?: number
          created_at?: string
          evidence_completeness?: number
          id?: string
          is_provisional?: boolean
          org_id?: string
          readiness_score?: number | null
          snapshot_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_score_run_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_score_run_org_id_snapshot_id_fkey"
            columns: ["org_id", "snapshot_id"]
            isOneToOne: false
            referencedRelation: "er_snapshot"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_session: {
        Row: {
          arc: string | null
          completed_at: string | null
          id: string
          kind: string
          metadata: Json
          org_id: string
          started_at: string
          started_by: string | null
          status: string
          title: string | null
          turn_count: number
          updated_at: string
        }
        Insert: {
          arc?: string | null
          completed_at?: string | null
          id?: string
          kind?: string
          metadata?: Json
          org_id: string
          started_at?: string
          started_by?: string | null
          status?: string
          title?: string | null
          turn_count?: number
          updated_at?: string
        }
        Update: {
          arc?: string | null
          completed_at?: string | null
          id?: string
          kind?: string
          metadata?: Json
          org_id?: string
          started_at?: string
          started_by?: string | null
          status?: string
          title?: string | null
          turn_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_session_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_share_access_log: {
        Row: {
          accessed_at: string
          accessed_by: string | null
          denial_reason: string | null
          id: string
          ip_address: string | null
          org_id: string
          outcome: string
          request_path: string | null
          share_link_id: string
          user_agent: string | null
        }
        Insert: {
          accessed_at?: string
          accessed_by?: string | null
          denial_reason?: string | null
          id?: string
          ip_address?: string | null
          org_id: string
          outcome: string
          request_path?: string | null
          share_link_id: string
          user_agent?: string | null
        }
        Update: {
          accessed_at?: string
          accessed_by?: string | null
          denial_reason?: string | null
          id?: string
          ip_address?: string | null
          org_id?: string
          outcome?: string
          request_path?: string | null
          share_link_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "er_share_access_log_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_share_access_log_org_id_share_link_id_fkey"
            columns: ["org_id", "share_link_id"]
            isOneToOne: false
            referencedRelation: "er_share_link"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_share_link: {
        Row: {
          access_count: number
          artifact_id: string
          artifact_version_id: string | null
          created_at: string
          created_by: string | null
          disclosure_stage: string
          expires_at: string
          failed_attempt_count: number
          id: string
          label: string | null
          last_failed_at: string | null
          locked_until: string | null
          max_accesses: number | null
          org_id: string
          passcode_hash: string | null
          revoked_at: string | null
          token_hash: string
          watermark: string | null
        }
        Insert: {
          access_count?: number
          artifact_id: string
          artifact_version_id?: string | null
          created_at?: string
          created_by?: string | null
          disclosure_stage: string
          expires_at: string
          failed_attempt_count?: number
          id?: string
          label?: string | null
          last_failed_at?: string | null
          locked_until?: string | null
          max_accesses?: number | null
          org_id: string
          passcode_hash?: string | null
          revoked_at?: string | null
          token_hash: string
          watermark?: string | null
        }
        Update: {
          access_count?: number
          artifact_id?: string
          artifact_version_id?: string | null
          created_at?: string
          created_by?: string | null
          disclosure_stage?: string
          expires_at?: string
          failed_attempt_count?: number
          id?: string
          label?: string | null
          last_failed_at?: string | null
          locked_until?: string | null
          max_accesses?: number | null
          org_id?: string
          passcode_hash?: string | null
          revoked_at?: string | null
          token_hash?: string
          watermark?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "er_share_link_org_id_artifact_id_fkey"
            columns: ["org_id", "artifact_id"]
            isOneToOne: false
            referencedRelation: "er_artifact"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_share_link_org_id_artifact_version_id_fkey"
            columns: ["org_id", "artifact_version_id"]
            isOneToOne: false
            referencedRelation: "er_artifact_version"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_share_link_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_snapshot: {
        Row: {
          created_at: string
          fact_cutoff: string
          fact_manifest: Json
          hash: string
          id: string
          org_id: string
          schema_version: number
        }
        Insert: {
          created_at?: string
          fact_cutoff?: string
          fact_manifest: Json
          hash: string
          id?: string
          org_id: string
          schema_version: number
        }
        Update: {
          created_at?: string
          fact_cutoff?: string
          fact_manifest?: Json
          hash?: string
          id?: string
          org_id?: string
          schema_version?: number
        }
        Relationships: [
          {
            foreignKeyName: "er_snapshot_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
      er_turn: {
        Row: {
          answer_message_id: string
          committed_at: string
          extraction: Json
          extraction_model: string | null
          id: string
          idempotency_key: string
          next_intent_key: string | null
          ordinal: number
          org_id: string
          question_message_id: string | null
          session_id: string
        }
        Insert: {
          answer_message_id: string
          committed_at?: string
          extraction?: Json
          extraction_model?: string | null
          id?: string
          idempotency_key: string
          next_intent_key?: string | null
          ordinal: number
          org_id: string
          question_message_id?: string | null
          session_id: string
        }
        Update: {
          answer_message_id?: string
          committed_at?: string
          extraction?: Json
          extraction_model?: string | null
          id?: string
          idempotency_key?: string
          next_intent_key?: string | null
          ordinal?: number
          org_id?: string
          question_message_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_turn_org_id_answer_message_id_fkey"
            columns: ["org_id", "answer_message_id"]
            isOneToOne: false
            referencedRelation: "er_message"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_turn_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_turn_org_id_question_message_id_fkey"
            columns: ["org_id", "question_message_id"]
            isOneToOne: false
            referencedRelation: "er_message"
            referencedColumns: ["org_id", "id"]
          },
          {
            foreignKeyName: "er_turn_org_id_session_id_fkey"
            columns: ["org_id", "session_id"]
            isOneToOne: false
            referencedRelation: "er_session"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_valuation_run: {
        Row: {
          asking_price: number | null
          assumptions: Json
          created_at: string
          debt: number
          enterprise_value_high: number
          enterprise_value_low: number
          excess_cash: number
          id: string
          method: string
          multiple_high: number
          multiple_low: number
          net_proceeds_high: number | null
          net_proceeds_low: number | null
          normalized_earnings: number
          org_id: string
          snapshot_id: string | null
          tax_rate_pct: number
          transaction_cost_pct: number
        }
        Insert: {
          asking_price?: number | null
          assumptions?: Json
          created_at?: string
          debt?: number
          enterprise_value_high: number
          enterprise_value_low: number
          excess_cash?: number
          id?: string
          method: string
          multiple_high: number
          multiple_low: number
          net_proceeds_high?: number | null
          net_proceeds_low?: number | null
          normalized_earnings: number
          org_id: string
          snapshot_id?: string | null
          tax_rate_pct?: number
          transaction_cost_pct?: number
        }
        Update: {
          asking_price?: number | null
          assumptions?: Json
          created_at?: string
          debt?: number
          enterprise_value_high?: number
          enterprise_value_low?: number
          excess_cash?: number
          id?: string
          method?: string
          multiple_high?: number
          multiple_low?: number
          net_proceeds_high?: number | null
          net_proceeds_low?: number | null
          normalized_earnings?: number
          org_id?: string
          snapshot_id?: string | null
          tax_rate_pct?: number
          transaction_cost_pct?: number
        }
        Relationships: [
          {
            foreignKeyName: "er_valuation_run_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "er_valuation_run_org_id_snapshot_id_fkey"
            columns: ["org_id", "snapshot_id"]
            isOneToOne: false
            referencedRelation: "er_snapshot"
            referencedColumns: ["org_id", "id"]
          },
        ]
      }
      er_work_item: {
        Row: {
          assignee_user_id: string | null
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          effort: string | null
          horizon: string | null
          id: string
          impact_high: number | null
          impact_low: number | null
          org_id: string
          priority: number
          score_lift: number | null
          source_id: string | null
          source_type: string | null
          status: string
          title: string
          updated_at: string
          work_type: string
        }
        Insert: {
          assignee_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          effort?: string | null
          horizon?: string | null
          id?: string
          impact_high?: number | null
          impact_low?: number | null
          org_id: string
          priority?: number
          score_lift?: number | null
          source_id?: string | null
          source_type?: string | null
          status?: string
          title: string
          updated_at?: string
          work_type: string
        }
        Update: {
          assignee_user_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          effort?: string | null
          horizon?: string | null
          id?: string
          impact_high?: number | null
          impact_low?: number | null
          org_id?: string
          priority?: number
          score_lift?: number | null
          source_id?: string | null
          source_type?: string | null
          status?: string
          title?: string
          updated_at?: string
          work_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "er_work_item_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "er_org"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      er_accept_invite: { Args: { p_token: string }; Returns: string }
      er_append_assistant_question: {
        Args: {
          p_client_message_id: string
          p_content: string
          p_intent_key: string
          p_metadata?: Json
          p_org_id: string
          p_session_id: string
        }
        Returns: Json
      }
      er_append_event: {
        Args: {
          p_event_type: string
          p_org_id: string
          p_payload?: Json
          p_subject_id?: string
          p_subject_type?: string
        }
        Returns: string
      }
      er_can_read_org: { Args: { p_org_id: string }; Returns: boolean }
      er_can_write_org: { Args: { p_org_id: string }; Returns: boolean }
      er_commit_turn: {
        Args: {
          p_answer_message: Json
          p_conflicts: Json
          p_facts: Json
          p_idempotency_key: string
          p_observations: Json
          p_org_id: string
          p_requirement_states: Json
          p_session_id: string
          p_turn: Json
        }
        Returns: Json
      }
      er_create_invite: {
        Args: {
          p_email: string
          p_expires_at?: string
          p_org_id: string
          p_role: string
        }
        Returns: Json
      }
      er_create_org: {
        Args: { p_kind?: string; p_name: string; p_slug: string }
        Returns: string
      }
      er_create_share_link: {
        Args: {
          p_artifact_id: string
          p_artifact_version_id: string
          p_expires_at: string
          p_max_accesses?: number
          p_org_id: string
          p_passcode?: string
          p_stage: string
          p_watermark?: string
        }
        Returns: Json
      }
      er_demo_read: { Args: { p_slug: string }; Returns: Json }
      er_is_org_admin: { Args: { p_org_id: string }; Returns: boolean }
      er_json_matches: {
        Args: { p_type: string; p_value: Json }
        Returns: boolean
      }
      er_record_ai_call: {
        Args: {
          p_cost_usd: number
          p_error_code?: string
          p_input_tokens: number
          p_latency_ms: number
          p_model: string
          p_org_id: string
          p_output_tokens: number
          p_provider: string
          p_purpose: string
          p_request_id: string
          p_session_id: string
          p_status: string
        }
        Returns: string
      }
      er_resolve_conflict: {
        Args: { p_conflict_id: string; p_org_id: string; p_resolution: string }
        Returns: Json
      }
      er_revoke_invite: {
        Args: { p_invite_id: string; p_org_id: string }
        Returns: Json
      }
      er_share_link_read: {
        Args: { p_passcode?: string; p_request_path?: string; p_token: string }
        Returns: Json
      }
      er_store_analysis_bundle: {
        Args: {
          p_org_id: string
          p_pillars: Json
          p_projections: Json
          p_score: Json
          p_snapshot: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
