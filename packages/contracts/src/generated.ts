export interface paths {
    "/api/v1/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["HealthController_getHealth"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/bootstrap": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["UsersController_bootstrap"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["UsersController_getMe"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["UsersController_updateMe"];
        trace?: never;
    };
    "/api/v1/me/consent-versions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ConsentController_documents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/optional-consent-versions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ConsentController_optionalVersions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/me/consents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ConsentController_list"];
        put?: never;
        post: operations["ConsentController_record"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/education/categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["EducationController_categories"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/education/articles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["EducationController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/education/articles/{slug}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["EducationController_detail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/articles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["EditorialController_list"];
        put?: never;
        post: operations["EditorialController_create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/articles/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["EditorialController_detail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["EditorialController_update"];
        trace?: never;
    };
    "/api/v1/admin/articles/{id}/submit-review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["EditorialController_submit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/articles/{id}/review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["EditorialController_review"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/articles/{id}/publish": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["EditorialController_publish"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/articles/{id}/archive": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["EditorialController_archive"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recovery/checkins": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["RecoveryController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recovery/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["RecoveryController_summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/recovery/checkins/{localDate}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["RecoveryController_save"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/dashboard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["DashboardController_summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/interventions/templates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["InterventionController_templates"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/interventions/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["InterventionController_listSessions"];
        put?: never;
        post: operations["InterventionController_createSession"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/screening/instruments/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ScreeningController_currentInstrument"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["CommunityController_status"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/circles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["CommunityController_listCircles"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/circles/{id}/join": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["CommunityController_joinCircle"];
        delete: operations["CommunityController_leaveCircle"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/posts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["CommunityController_listPosts"];
        put?: never;
        post: operations["CommunityController_createPost"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/posts/mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["CommunityController_listMyPosts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/posts/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["CommunityController_getPost"];
        put?: never;
        post?: never;
        delete: operations["CommunityController_deletePost"];
        options?: never;
        head?: never;
        patch: operations["CommunityController_updatePost"];
        trace?: never;
    };
    "/api/v1/community/posts/{id}/comments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["CommunityController_listComments"];
        put?: never;
        post: operations["CommunityController_createComment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/posts/{id}/support": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["CommunityController_addSupport"];
        post?: never;
        delete: operations["CommunityController_removeSupport"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/posts/{id}/bookmark": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["CommunityController_addBookmark"];
        post?: never;
        delete: operations["CommunityController_removeBookmark"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/blocks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["CommunityController_listBlocks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/blocks/{userId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["CommunityController_blockUser"];
        post?: never;
        delete: operations["CommunityController_unblockUser"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/community/reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["CommunityController_createReport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/queue": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ModerationController_queue"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/cases/{targetId}/decision": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ModerationController_decideCase"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/reports/{id}/dismiss": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ModerationController_dismissReport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/sanctions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ModerationController_listSanctions"];
        put?: never;
        post: operations["ModerationController_createSanction"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/sanctions/{id}/revoke": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ModerationController_revokeSanction"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/feature-flags/community-write": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ModerationController_getCommunityWriteFlag"];
        put: operations["ModerationController_updateCommunityWriteFlag"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/audit-logs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ModerationController_listAuditLogs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/level": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_getLevel"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/level/visibility": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["KaryaController_setLevelVisibility"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/earnings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_getEarnings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/skills": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_listSkills"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/my-skills": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_listMySkills"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/my-skills/{skillCode}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["KaryaController_upsertMySkill"];
        post?: never;
        delete: operations["KaryaController_deleteMySkill"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/jobs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_listOpenJobs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/jobs/{id}/cover": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_getJobCover"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/jobs/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_getOpenJob"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/jobs/{id}/claim": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["KaryaController_claimJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/assignments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_listAssignments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/assignments/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["KaryaController_getAssignment"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/assignments/{id}/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["KaryaController_startAssignment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/assignments/{id}/submissions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["KaryaController_createSubmission"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/submissions/{id}/review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["KaryaController_reviewSubmission"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/assignments/{id}/disputes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["KaryaController_openDispute"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/assignments/{id}/payment-proof": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["KaryaController_submitPaymentProof"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/karya/assignments/{id}/confirm-payment": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["KaryaController_confirmPayment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/partner/images": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["PartnerController_uploadImage"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/partner/profile/logo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["PartnerController_getLogo"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["PartnerController_updateLogo"];
        trace?: never;
    };
    "/api/v1/partner/profile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["PartnerController_getMyProfile"];
        put?: never;
        post: operations["PartnerController_applyProfile"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/partner/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["PartnerController_getPartnerSummary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/partner/jobs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["PartnerController_listPartnerJobs"];
        put?: never;
        post: operations["PartnerController_createJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/partner/jobs/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["PartnerController_getPartnerJob"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["PartnerController_updateJob"];
        trace?: never;
    };
    "/api/v1/partner/jobs/{id}/submit-review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["PartnerController_submitForReview"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/partner/jobs/{id}/close": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["PartnerController_closeJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/karya/skill-catalog": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["AdminKaryaController_getSkillCatalog"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/karya/skill-categories/{code}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["AdminKaryaController_saveSkillCategory"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/karya/skills/{code}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["AdminKaryaController_saveSkill"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/partners": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["AdminKaryaController_listPartners"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/partners/{id}/decision": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["AdminKaryaController_decidePartner"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/jobs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["AdminKaryaController_listJobs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/jobs/{id}/decision": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["AdminKaryaController_decideJob"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/disputes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["AdminKaryaController_listDisputes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/admin/disputes/{id}/resolve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["AdminKaryaController_resolveDispute"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/uploads/sign": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["UploadsController_signUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/uploads/sign-download": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["UploadsController_signDownload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/categories": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_listCategories"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/transactions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_listTransactions"];
        put?: never;
        post: operations["FinanceController_createTransaction"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/transactions/{id}/void": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["FinanceController_voidTransaction"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/import-karya": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_listImportableKaryaPayments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/import-karya/{paymentId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["FinanceController_importKaryaPayment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_getSummary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/debts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_listDebts"];
        put?: never;
        post: operations["FinanceController_createDebt"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/debts/{id}/payments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["FinanceController_recordDebtPayment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/debts/{id}/payments/{paymentId}/void": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["FinanceController_voidDebtPayment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/debts/{id}/projection": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_getDebtProjection"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/goals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_listGoals"];
        put?: never;
        post: operations["FinanceController_createGoal"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/goals/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["FinanceController_updateGoal"];
        trace?: never;
    };
    "/api/v1/finance/goals/{id}/allocations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["FinanceController_recordGoalAllocation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/goals/{id}/allocations/{allocationId}/void": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["FinanceController_voidGoalAllocation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/payday": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["FinanceController_getPayday"];
        put: operations["FinanceController_upsertPaydayPlan"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/finance/payday/cycles/{cycleMonth}/items/{itemId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: operations["FinanceController_togglePaydayItem"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports/upload-sign": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ReportingController_signUpload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ReportingController_create"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports/mine": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ReportingController_listMine"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ReportingController_getDetail"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/reports/{id}/evidences/{evidenceId}/sign-download": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ReportingController_signEvidenceDownload"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/gambling-reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ModerationReportingController_listQueue"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/moderation/gambling-reports/{id}/transition": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ModerationReportingController_transition"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/professionals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ConsultationController_listProfessionals"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/professionals/{id}/slots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ConsultationController_listProfessionalSlots"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/professional/slots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ConsultationController_createSlot"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/appointments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["ConsultationController_listAppointments"];
        put?: never;
        post: operations["ConsultationController_createAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/appointments/{id}/confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ConsultationController_confirmAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/appointments/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ConsultationController_cancelAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/appointments/{id}/reschedule": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ConsultationController_rescheduleAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/appointments/{id}/complete": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["ConsultationController_completeAppointment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/conversations/for-assignment/{assignmentId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["MessagingController_openForAssignment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/conversations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["MessagingController_listConversations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/conversations/{id}/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["MessagingController_listMessages"];
        put?: never;
        post: operations["MessagingController_sendMessage"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/conversations/{id}/messages/photo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["MessagingController_sendMessagePhoto"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/conversations/{id}/messages/{messageId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["MessagingController_getMessage"];
        put?: never;
        post?: never;
        delete: operations["MessagingController_retractMessage"];
        options?: never;
        head?: never;
        patch: operations["MessagingController_editMessage"];
        trace?: never;
    };
    "/api/v1/conversations/{id}/messages/{messageId}/photo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["MessagingController_getMessagePhoto"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/conversations/{id}/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["MessagingController_markRead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["NotificationsController_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/read-all": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["NotificationsController_markAllRead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/notifications/{id}/read": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["NotificationsController_markRead"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        BootstrapProfileDto: {
            username: string;
            /** @example Asia/Jakarta */
            timezone: string;
            /** @enum {boolean} */
            adultConsent: true;
        };
        ProfileResponseDto: {
            /** Format: uuid */
            id: string;
            username: string;
            timezone: string;
            locale: string;
            /** @enum {string} */
            status: "ACTIVE" | "SUSPENDED" | "DELETION_PENDING";
            adultConfirmed: boolean;
            hideStreak: boolean;
            roles: string[];
        };
        ProfileEnvelopeDto: {
            data: components["schemas"]["ProfileResponseDto"];
        };
        ProfileSetupRequiredDto: {
            /** @enum {string} */
            code: "PROFILE_SETUP_REQUIRED";
            message: string;
            /** Format: uuid */
            requestId: string;
        };
        ProfileSetupRequiredEnvelopeDto: {
            error: components["schemas"]["ProfileSetupRequiredDto"];
        };
        UpdateProfileDto: {
            username?: string;
            /** @example Asia/Jakarta */
            timezone?: string;
            /** @description Sembunyikan angka streak di antarmuka tanpa menghapus hitungan otoritatif (D-036). */
            hideStreak?: boolean;
        };
        ConsentDocumentDto: {
            /** @enum {string} */
            purpose: "terms" | "privacy";
            version: string;
            /** Format: uri */
            documentUrl: string;
        };
        ConsentDocumentsEnvelopeDto: {
            data: components["schemas"]["ConsentDocumentDto"][];
        };
        ConsentDocumentsUnavailableDto: {
            /** @enum {string} */
            code: "SERVICE_UNAVAILABLE";
            message: string;
            /** Format: uuid */
            requestId: string;
        };
        ConsentDocumentsUnavailableEnvelopeDto: {
            error: components["schemas"]["ConsentDocumentsUnavailableDto"];
        };
        OptionalConsentVersionDto: {
            /** @enum {string} */
            purpose: "screening" | "intervention" | "partner_summary" | "notifications";
            version: string;
            /** Format: uri */
            documentUrl?: string;
        };
        OptionalConsentVersionsEnvelopeDto: {
            data: components["schemas"]["OptionalConsentVersionDto"][];
        };
        ConsentResponseDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            purpose: "terms" | "privacy" | "screening" | "intervention" | "partner_summary" | "notifications";
            version: string;
            /** Format: date-time */
            grantedAt: string;
            /** Format: date-time */
            revokedAt: string | null;
        };
        ConsentListEnvelopeDto: {
            data: components["schemas"]["ConsentResponseDto"][];
        };
        RecordConsentDto: {
            /** @enum {string} */
            purpose: "terms" | "privacy" | "screening" | "intervention" | "partner_summary" | "notifications";
            version: string;
            granted: boolean;
            /**
             * Format: uuid
             * @description Unique ID for the consent record; reuse it on retries.
             */
            consentId: string;
        };
        ConsentEnvelopeDto: {
            data: components["schemas"]["ConsentResponseDto"];
        };
        ArticleCategoryDto: {
            slug: string;
            name: string;
        };
        ArticleCategoriesEnvelopeDto: {
            data: components["schemas"]["ArticleCategoryDto"][];
        };
        PublicArticleSummaryDto: {
            slug: string;
            title: string;
            summary: string;
            /** @enum {string} */
            kind: "INTERNAL" | "EXTERNAL";
            category: components["schemas"]["ArticleCategoryDto"];
            /** Format: date-time */
            publishedAt: string;
            /** Format: date-time */
            reviewedAt: string;
            editorialCredit: string;
        };
        ArticlePageMetaDto: {
            nextCursor?: string;
        };
        PublicArticlesEnvelopeDto: {
            data: components["schemas"]["PublicArticleSummaryDto"][];
            meta: components["schemas"]["ArticlePageMetaDto"];
        };
        ArticleSourceDto: {
            title: string;
            publisher: string;
            /** Format: uri */
            url: string;
        };
        PublicArticleDto: {
            slug: string;
            title: string;
            summary: string;
            /** @enum {string} */
            kind: "INTERNAL" | "EXTERNAL";
            category: components["schemas"]["ArticleCategoryDto"];
            /** Format: date-time */
            publishedAt: string;
            /** Format: date-time */
            reviewedAt: string;
            editorialCredit: string;
            body: string;
            sources: components["schemas"]["ArticleSourceDto"][];
        };
        PublicArticleEnvelopeDto: {
            data: components["schemas"]["PublicArticleDto"];
        };
        EditorialArticleSummaryDto: {
            slug: string;
            title: string;
            summary: string;
            /** @enum {string} */
            kind: "INTERNAL" | "EXTERNAL";
            category: components["schemas"]["ArticleCategoryDto"];
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "DRAFT" | "PENDING_REVIEW" | "REVISION_REQUIRED" | "REJECTED" | "PUBLISHED" | "ARCHIVED";
            revision: number;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        EditorialArticlesEnvelopeDto: {
            data: components["schemas"]["EditorialArticleSummaryDto"][];
            meta: components["schemas"]["ArticlePageMetaDto"];
        };
        ArticleDecisionReasonDto: {
            revision: number;
            reason: string;
        };
        EditorialArticleWithHistoryDto: {
            slug: string;
            title: string;
            summary: string;
            /** @enum {string} */
            kind: "INTERNAL" | "EXTERNAL";
            category: components["schemas"]["ArticleCategoryDto"];
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "DRAFT" | "PENDING_REVIEW" | "REVISION_REQUIRED" | "REJECTED" | "PUBLISHED" | "ARCHIVED";
            revision: number;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: uuid */
            categoryId: string;
            /** Format: uuid */
            authorId: string;
            /** Format: uuid */
            editorialReviewerId: string | null;
            body: string;
            sources: components["schemas"]["ArticleSourceDto"][];
            requiresClinicalReview: boolean;
            reviewReason: string | null;
            /** Format: date-time */
            reviewedAt: string | null;
            /** Format: date-time */
            publishedAt: string | null;
            decisionReasons: components["schemas"]["ArticleDecisionReasonDto"][];
        };
        EditorialArticleWithHistoryEnvelopeDto: {
            data: components["schemas"]["EditorialArticleWithHistoryDto"];
        };
        CreateArticleDto: {
            slug: string;
            /** @enum {string} */
            kind: "INTERNAL" | "EXTERNAL";
            category: string;
            title: string;
            summary: string;
            body: string;
            sources: components["schemas"]["ArticleSourceDto"][];
            requiresClinicalReview: boolean;
        };
        EditorialArticleDto: {
            slug: string;
            title: string;
            summary: string;
            /** @enum {string} */
            kind: "INTERNAL" | "EXTERNAL";
            category: components["schemas"]["ArticleCategoryDto"];
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "DRAFT" | "PENDING_REVIEW" | "REVISION_REQUIRED" | "REJECTED" | "PUBLISHED" | "ARCHIVED";
            revision: number;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: uuid */
            categoryId: string;
            /** Format: uuid */
            authorId: string;
            /** Format: uuid */
            editorialReviewerId: string | null;
            body: string;
            sources: components["schemas"]["ArticleSourceDto"][];
            requiresClinicalReview: boolean;
            reviewReason: string | null;
            /** Format: date-time */
            reviewedAt: string | null;
            /** Format: date-time */
            publishedAt: string | null;
        };
        EditorialArticleEnvelopeDto: {
            data: components["schemas"]["EditorialArticleDto"];
        };
        UpdateArticleDto: {
            slug?: string;
            /** @enum {string} */
            kind?: "INTERNAL" | "EXTERNAL";
            category?: string;
            title?: string;
            summary?: string;
            body?: string;
            sources?: components["schemas"]["ArticleSourceDto"][];
            requiresClinicalReview?: boolean;
            revision: number;
        };
        ArticleRevisionDto: {
            revision: number;
        };
        ReviewArticleDto: {
            revision: number;
            reason: string;
            /** @enum {string} */
            decision: "REVISION_REQUIRED" | "REJECTED";
        };
        PublishArticleDto: {
            revision: number;
            /** @enum {boolean} */
            confirmNoClinicalGuidance: true;
        };
        ArchiveArticleDto: {
            revision: number;
            reason: string;
        };
        CheckinEntryDto: {
            /** Format: date */
            localDate: string;
            timezoneAtEntry: string;
            /** @enum {string} */
            gamblingStatus: "NO" | "YES" | "SKIP";
            urgeLevel: number | null;
            triggers: ("MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER")[];
            note: string | null;
            revision: number;
        };
        CheckinListEnvelopeDto: {
            data: components["schemas"]["CheckinEntryDto"][];
        };
        EarnedMilestoneDto: {
            code: string;
            threshold: number;
            label: string;
            /** Format: date-time */
            unlockedAt: string;
        };
        RecoverySummaryDto: {
            /** Format: date */
            localToday: string;
            /** Format: date */
            asOfDate: string;
            todayProvisional: boolean;
            checkinStreak: number;
            confirmedNoStreak: number;
            totalCheckins: number;
            confirmedNoDays: number;
            skippedDays: number;
            emptyDays: number;
            milestones: components["schemas"]["EarnedMilestoneDto"][];
        };
        RecoverySummaryEnvelopeDto: {
            data: components["schemas"]["RecoverySummaryDto"];
        };
        PutCheckinDto: {
            /** @enum {string} */
            gamblingStatus: "NO" | "YES" | "SKIP";
            urgeLevel?: number | null;
            triggers?: ("MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER")[] | null;
            note?: string | null;
            revision: number;
        };
        CheckinSaveDto: {
            /** Format: date */
            localToday: string;
            /** Format: date */
            asOfDate: string;
            todayProvisional: boolean;
            checkinStreak: number;
            confirmedNoStreak: number;
            totalCheckins: number;
            confirmedNoDays: number;
            skippedDays: number;
            emptyDays: number;
            milestones: components["schemas"]["EarnedMilestoneDto"][];
            /** Format: date */
            localDate: string;
            revision: number;
        };
        CheckinSaveEnvelopeDto: {
            data: components["schemas"]["CheckinSaveDto"];
        };
        DashboardRecoveryDto: {
            /** Format: date */
            localToday: string;
            /** Format: date */
            asOfDate: string;
            todayProvisional: boolean;
            checkinStreak: number;
            confirmedNoStreak: number;
            totalCheckins: number;
            confirmedNoDays: number;
            skippedDays: number;
            emptyDays: number;
            milestones: components["schemas"]["EarnedMilestoneDto"][];
            /** @enum {string|null} */
            todayStatus: "NO" | "YES" | "SKIP" | null;
            /** Format: date */
            recentRelapseDate: string | null;
            /** @description Preferensi menyembunyikan angka streak di UI tanpa menghapus hitungan backend (D-036). */
            hideStreak: boolean;
        };
        TriggerCountDto: {
            /** @enum {string} */
            trigger: "MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER";
            count: number;
        };
        DashboardTriggerPatternDto: {
            sufficientData: boolean;
            minRequired: number;
            sampleSize: number;
            /** @enum {integer} */
            windowDays: 7 | 30 | 60 | 90;
            topTriggers: components["schemas"]["TriggerCountDto"][];
            /** @enum {string} */
            source: "SELF_REPORT_CHECKINS";
            /** Format: date-time */
            updatedAt: string | null;
        };
        DashboardJedaDto: {
            consentActive: boolean;
            totalSessions: number;
            sessionsInWindow: number;
            /** Format: date-time */
            lastSessionAt: string | null;
            /** @enum {string|null} */
            lastTrigger: "MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER" | null;
        };
        DashboardKaryaDto: {
            available: boolean;
            activeAssignmentsCount: number | null;
            confirmedIncomeIdr: string | null;
            /** Format: date-time */
            updatedAt: string | null;
        };
        DashboardFinanceDto: {
            available: boolean;
            goalsCount: number | null;
            actualGoalsTotalIdr: string | null;
            /** Format: date-time */
            updatedAt: string | null;
        };
        DashboardConsultationDto: {
            available: boolean;
            /** Format: date-time */
            nextAppointmentAt: string | null;
            /** Format: date-time */
            updatedAt: string | null;
        };
        CrisisReferralDto: {
            title: string;
            guidance: string;
            helpRoute: string;
            officialChannelLabel: string;
            officialChannelUrl: string;
            emphasized: boolean;
        };
        DashboardActionDto: {
            /** @enum {string} */
            code: "IMMEDIATE_HELP" | "DAILY_CHECKIN" | "RELAPSE_REFLECTION" | "FINANCE_PLAN" | "ACTIVE_KARYA" | "SCHEDULED_HELP";
            priority: number;
            title: string;
            description: string;
            route: string;
            dismissible: boolean;
            /** @enum {string} */
            reasonCode: "ALWAYS_AVAILABLE_SUPPORT" | "TODAY_CHECKIN_EMPTY" | "RECENT_GAMBLING_REPORTED";
            reasonLabel: string;
            /** @enum {string} */
            source: "SYSTEM_SUPPORT" | "RECOVERY_CHECKINS" | "FINANCE" | "KARYA" | "CONSULTATION";
            /** Format: date-time */
            updatedAt: string;
        };
        DashboardDto: {
            /** Format: date */
            localToday: string;
            /** Format: date */
            asOfDate: string;
            timezone: string;
            /** @enum {integer} */
            windowDays: 7 | 30 | 60 | 90;
            /** Format: date-time */
            generatedAt: string;
            recovery: components["schemas"]["DashboardRecoveryDto"];
            triggerPattern: components["schemas"]["DashboardTriggerPatternDto"];
            jeda: components["schemas"]["DashboardJedaDto"];
            karya: components["schemas"]["DashboardKaryaDto"];
            finance: components["schemas"]["DashboardFinanceDto"];
            consultation: components["schemas"]["DashboardConsultationDto"];
            crisisReferral: components["schemas"]["CrisisReferralDto"];
            actions: components["schemas"]["DashboardActionDto"][];
            disclaimer: string;
        };
        DashboardEnvelopeDto: {
            data: components["schemas"]["DashboardDto"];
        };
        InterventionStepDto: {
            stepId: string;
            title: string;
            description: string;
            optional: boolean;
        };
        InterventionSupportOptionDto: {
            code: string;
            label: string;
            route: string;
        };
        InterventionTemplateDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            triggerCode: "MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER";
            version: number;
            title: string;
            steps: components["schemas"]["InterventionStepDto"][];
            supportOptions: components["schemas"]["InterventionSupportOptionDto"][];
            highDistressThreshold: number;
            highDistress: boolean;
            showKaryaOption: boolean;
            /** @enum {string} */
            guidanceScope: "NON_CLINICAL_SELF_HELP";
            clinicalReviewed: boolean;
            /** Format: date-time */
            reviewedAt: string | null;
            /** Format: uri */
            sourceUrl: string;
            disclaimer: string;
            crisisReferral: components["schemas"]["CrisisReferralDto"];
        };
        InterventionTemplatesEnvelopeDto: {
            data: components["schemas"]["InterventionTemplateDto"][];
        };
        CreateInterventionSessionDto: {
            /** Format: uuid */
            templateId: string;
            /** @enum {string} */
            triggerCode: "MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER";
            beforeLevel?: number;
            afterLevel?: number;
            chosenActions: string[];
            skippedSteps?: boolean;
            readyForKarya?: boolean;
            completed?: boolean;
        };
        InterventionSessionDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            templateId: string;
            /** @enum {string} */
            triggerCode: "MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER";
            beforeLevel: number | null;
            afterLevel: number | null;
            chosenActions: string[];
            skippedSteps: boolean;
            readyForKarya: boolean;
            showKaryaOption: boolean;
            highDistress: boolean;
            /** Format: date-time */
            completedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            crisisReferral: components["schemas"]["CrisisReferralDto"];
        };
        InterventionSessionEnvelopeDto: {
            data: components["schemas"]["InterventionSessionDto"];
        };
        InterventionSessionsMetaDto: {
            nextCursor?: string;
        };
        InterventionSessionsListEnvelopeDto: {
            data: components["schemas"]["InterventionSessionDto"][];
            meta?: components["schemas"]["InterventionSessionsMetaDto"];
        };
        CurrentScreeningInstrumentDto: {
            /** @enum {string} */
            mode: "REFLECTION_ONLY";
        };
        CurrentScreeningInstrumentEnvelopeDto: {
            data: components["schemas"]["CurrentScreeningInstrumentDto"];
        };
        CommunityStatusDto: {
            writeEnabled: boolean;
            /** Format: date-time */
            suspendedUntil: string | null;
        };
        CommunityStatusEnvelopeDto: {
            data: components["schemas"]["CommunityStatusDto"];
        };
        CircleItemDto: {
            /** Format: uuid */
            id: string;
            slug: string;
            title: string;
            description: string;
            rules: string;
            memberCount: number;
            joined: boolean;
        };
        CircleListEnvelopeDto: {
            data: components["schemas"]["CircleItemDto"][];
        };
        CircleEnvelopeDto: {
            data: components["schemas"]["CircleItemDto"];
        };
        CircleSummaryDto: {
            /** Format: uuid */
            id: string;
            slug: string;
            title: string;
        };
        PostItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            authorId: string;
            authorUsername: string;
            authorKaryaLevel?: number;
            /** @enum {string} */
            category: "JOURNEY" | "SUPPORT" | "MILESTONE" | "PRODUCTIVITY";
            circle?: components["schemas"]["CircleSummaryDto"] | null;
            body: string;
            /** @enum {string} */
            status: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED";
            revision: number;
            supportCount: number;
            commentCount: number;
            supportedByMe: boolean;
            bookmarkedByMe: boolean;
            isOwner: boolean;
            /** @enum {string|null} */
            latestModerationReasonCode: "APPROVED_SAFE" | "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "NEEDS_MORE_CONTEXT" | "POLICY_VIOLATION" | "NO_VIOLATION" | "APPEAL_ACCEPTED" | "MODERATOR_ON_DUTY" | "NO_MODERATOR_AVAILABLE" | "OTHER" | null;
            /** Format: date-time */
            editedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        CommunityCursorMetaDto: {
            nextCursor?: string;
        };
        PostListEnvelopeDto: {
            data: components["schemas"]["PostItemDto"][];
            meta?: components["schemas"]["CommunityCursorMetaDto"];
        };
        PostEnvelopeDto: {
            data: components["schemas"]["PostItemDto"];
        };
        CreatePostDto: {
            /** @enum {string} */
            category: "JOURNEY" | "SUPPORT" | "MILESTONE" | "PRODUCTIVITY";
            body: string;
            /**
             * Format: uuid
             * @description Opsional ID Recovery Circle tempat kiriman dibuat (wajib sudah bergabung, D-037).
             */
            circleId?: string;
        };
        UpdatePostDto: {
            /** @enum {string} */
            category?: "JOURNEY" | "SUPPORT" | "MILESTONE" | "PRODUCTIVITY";
            body: string;
            revision: number;
        };
        CommentItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            postId: string;
            /** Format: uuid */
            authorId: string;
            authorUsername: string;
            authorKaryaLevel?: number;
            /** Format: uuid */
            parentId: string | null;
            body: string;
            /** @enum {string} */
            status: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED";
            isOwner: boolean;
            /** Format: date-time */
            editedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        CommentListEnvelopeDto: {
            data: components["schemas"]["CommentItemDto"][];
            meta?: components["schemas"]["CommunityCursorMetaDto"];
        };
        CreateCommentDto: {
            body: string;
            /** Format: uuid */
            parentId?: string;
        };
        CommentEnvelopeDto: {
            data: components["schemas"]["CommentItemDto"];
        };
        SupportStateDto: {
            /** Format: uuid */
            postId: string;
            supported: boolean;
            supportCount: number;
        };
        SupportStateEnvelopeDto: {
            data: components["schemas"]["SupportStateDto"];
        };
        BookmarkStateDto: {
            /** Format: uuid */
            postId: string;
            bookmarked: boolean;
        };
        BookmarkStateEnvelopeDto: {
            data: components["schemas"]["BookmarkStateDto"];
        };
        BlockItemDto: {
            /** Format: uuid */
            blockedUserId: string;
            blockedUsername: string;
            /** Format: date-time */
            createdAt: string;
        };
        BlockListEnvelopeDto: {
            data: components["schemas"]["BlockItemDto"][];
        };
        BlockStateDto: {
            /** Format: uuid */
            blockedUserId: string;
            blocked: boolean;
        };
        BlockStateEnvelopeDto: {
            data: components["schemas"]["BlockStateDto"];
        };
        CreateReportDto: {
            /** @enum {string} */
            targetType: "POST" | "COMMENT";
            /** Format: uuid */
            targetId: string;
            /** @enum {string} */
            reasonCode: "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "OTHER";
            note?: string;
        };
        ReportResponseDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "OPEN" | "RESOLVED" | "DISMISSED";
            /** @enum {string} */
            reasonCode: "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "OTHER";
            /** Format: date-time */
            createdAt: string;
        };
        ReportEnvelopeDto: {
            data: components["schemas"]["ReportResponseDto"];
        };
        ModerationCircleSummaryDto: {
            /** Format: uuid */
            id: string;
            slug: string;
            title: string;
        };
        ModerationQueueItemDto: {
            /** @enum {string} */
            scope: "POST" | "COMMENT" | "REPORT";
            /** Format: uuid */
            id: string;
            status: string;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: uuid */
            postId?: Record<string, never> | null;
            /** Format: uuid */
            commentId?: Record<string, never> | null;
            /** Format: uuid */
            parentId?: Record<string, never> | null;
            /** @enum {string|null} */
            category?: "JOURNEY" | "SUPPORT" | "MILESTONE" | "PRODUCTIVITY" | null;
            circle?: components["schemas"]["ModerationCircleSummaryDto"] | null;
            body?: string | null;
            revision?: number | null;
            /** Format: uuid */
            authorId?: Record<string, never> | null;
            authorUsername?: string | null;
            /** @enum {string|null} */
            reasonCode?: "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "OTHER" | null;
            reporterNote?: string | null;
            /** @enum {string|null} */
            targetType?: "POST" | "COMMENT" | null;
            /** Format: uuid */
            targetId?: Record<string, never> | null;
            /** @enum {string|null} */
            targetStatus?: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED" | null;
            targetBody?: string | null;
            /** Format: uuid */
            targetAuthorId?: Record<string, never> | null;
            targetAuthorUsername?: string | null;
            parentBody?: string | null;
            parentAuthorUsername?: string | null;
        };
        ModerationCursorMetaDto: {
            nextCursor?: string;
        };
        ModerationQueueEnvelopeDto: {
            data: components["schemas"]["ModerationQueueItemDto"][];
            meta?: components["schemas"]["ModerationCursorMetaDto"];
        };
        ModerationDecisionDto: {
            /** @enum {string} */
            targetType: "POST" | "COMMENT";
            /** @enum {string} */
            decision: "APPROVE" | "HOLD" | "REJECT" | "REMOVE";
            /**
             * @example APPROVED_SAFE
             * @enum {string}
             */
            reasonCode: "APPROVED_SAFE" | "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "NEEDS_MORE_CONTEXT" | "POLICY_VIOLATION" | "NO_VIOLATION" | "APPEAL_ACCEPTED" | "MODERATOR_ON_DUTY" | "NO_MODERATOR_AVAILABLE" | "OTHER";
            note?: string;
            /** Format: uuid */
            reportId?: string;
        };
        ModerationDecisionResultDto: {
            /** Format: uuid */
            actionId: string;
            /** @enum {string} */
            targetType: "POST" | "COMMENT";
            /** Format: uuid */
            targetId: string;
            /** @enum {string} */
            decision: "APPROVE" | "HOLD" | "REJECT" | "REMOVE";
            /** @enum {string} */
            previousStatus: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED";
            /** @enum {string} */
            newStatus: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED";
            reasonCode: string;
            resolvedReportsCount: number;
            /** Format: date-time */
            createdAt: string;
        };
        ModerationDecisionEnvelopeDto: {
            data: components["schemas"]["ModerationDecisionResultDto"];
        };
        DismissReportDto: {
            /**
             * @example NO_VIOLATION
             * @enum {string}
             */
            reasonCode: "APPROVED_SAFE" | "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "NEEDS_MORE_CONTEXT" | "POLICY_VIOLATION" | "NO_VIOLATION" | "APPEAL_ACCEPTED" | "MODERATOR_ON_DUTY" | "NO_MODERATOR_AVAILABLE" | "OTHER";
            note?: string;
        };
        ReportDismissResultDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "OPEN" | "RESOLVED" | "DISMISSED";
            /** Format: date-time */
            updatedAt: string;
        };
        ReportDismissEnvelopeDto: {
            data: components["schemas"]["ReportDismissResultDto"];
        };
        SanctionItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            userId: string;
            username: string;
            /** @enum {string} */
            action: "WARN" | "SUSPEND";
            reasonCode: string;
            /** Format: uuid */
            issuedBy: string | null;
            /** Format: uuid */
            revokedBy: string | null;
            /** Format: date-time */
            startsAt: string;
            /** Format: date-time */
            endsAt: string | null;
            /** Format: date-time */
            revokedAt: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        SanctionListEnvelopeDto: {
            data: components["schemas"]["SanctionItemDto"][];
            meta?: components["schemas"]["ModerationCursorMetaDto"];
        };
        CreateSanctionDto: {
            /** Format: uuid */
            userId: string;
            /** @enum {string} */
            action: "WARN" | "SUSPEND";
            /**
             * @example PROMO_GAMBLING
             * @enum {string}
             */
            reasonCode: "APPROVED_SAFE" | "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "NEEDS_MORE_CONTEXT" | "POLICY_VIOLATION" | "NO_VIOLATION" | "APPEAL_ACCEPTED" | "MODERATOR_ON_DUTY" | "NO_MODERATOR_AVAILABLE" | "OTHER";
            /** @description Wajib diisi untuk action SUSPEND (1 sampai 720 jam / maks 30 hari). */
            durationHours?: number;
        };
        SanctionEnvelopeDto: {
            data: components["schemas"]["SanctionItemDto"];
        };
        RevokeSanctionDto: {
            /**
             * @example APPEAL_ACCEPTED
             * @enum {string}
             */
            reasonCode: "APPROVED_SAFE" | "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "NEEDS_MORE_CONTEXT" | "POLICY_VIOLATION" | "NO_VIOLATION" | "APPEAL_ACCEPTED" | "MODERATOR_ON_DUTY" | "NO_MODERATOR_AVAILABLE" | "OTHER";
        };
        CommunityWriteFlagDto: {
            key: string;
            environment: string;
            enabled: boolean;
            /** Format: date-time */
            updatedAt: string;
        };
        CommunityWriteFlagEnvelopeDto: {
            data: components["schemas"]["CommunityWriteFlagDto"];
        };
        UpdateCommunityWriteFlagDto: {
            enabled: boolean;
            /**
             * @example MODERATOR_ON_DUTY
             * @enum {string}
             */
            reasonCode: "APPROVED_SAFE" | "PROMO_GAMBLING" | "EXTERNAL_LINK_OR_CONTACT" | "HARASSMENT" | "SELF_HARM_CONCERN" | "SPAM" | "NEEDS_MORE_CONTEXT" | "POLICY_VIOLATION" | "NO_VIOLATION" | "APPEAL_ACCEPTED" | "MODERATOR_ON_DUTY" | "NO_MODERATOR_AVAILABLE" | "OTHER";
        };
        ModerationAuditItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            actorId: string | null;
            action: string;
            entityType: string;
            /** Format: uuid */
            entityId: string | null;
            /** Format: uuid */
            requestId: string;
            metadata: Record<string, never>;
            /** Format: date-time */
            occurredAt: string;
        };
        ModerationAuditListEnvelopeDto: {
            data: components["schemas"]["ModerationAuditItemDto"][];
            meta?: components["schemas"]["ModerationCursorMetaDto"];
        };
        KaryaLevelDto: {
            level: number;
            checkinDays: number;
            completedAssignments: number;
            maximumRewardIdr: string | null;
            nextLevelDays: number | null;
            showInCommunity: boolean;
        };
        KaryaLevelEnvelopeDto: {
            data: components["schemas"]["KaryaLevelDto"];
        };
        SetKaryaLevelVisibilityDto: {
            showInCommunity: boolean;
        };
        KaryaEarningsDto: {
            /** @example 350000 */
            confirmedIncomeIdr: string;
        };
        KaryaEarningsEnvelopeDto: {
            data: components["schemas"]["KaryaEarningsDto"];
        };
        SkillItemDto: {
            /** Format: uuid */
            id: string;
            code: string;
            name: string;
            category?: string;
        };
        SkillListEnvelopeDto: {
            data: components["schemas"]["SkillItemDto"][];
        };
        UserSkillItemDto: {
            /** Format: uuid */
            skillId: string;
            skillCode: string;
            skillName: string;
            level: number;
            /** @enum {string} */
            source: "SELF_DECLARED" | "VERIFIED_WORK" | "ADMIN_VERIFIED";
            /** Format: date-time */
            verifiedAt: string | null;
            /** Format: date-time */
            updatedAt: string;
        };
        UserSkillListEnvelopeDto: {
            data: components["schemas"]["UserSkillItemDto"][];
        };
        UpsertUserSkillDto: {
            /** @description Level keterampilan (self-declared dibatasi 1..2; level lebih tinggi berasal dari pekerjaan terverifikasi). */
            level: number;
        };
        UserSkillEnvelopeDto: {
            data: components["schemas"]["UserSkillItemDto"];
        };
        DeleteUserSkillResultDto: {
            deleted: boolean;
            skillCode: string;
        };
        DeleteUserSkillEnvelopeDto: {
            data: components["schemas"]["DeleteUserSkillResultDto"];
        };
        PartnerSummaryDto: {
            /** Format: uuid */
            id: string;
            displayName: string;
            demoOnly: boolean;
            /** @enum {string} */
            status: "PENDING" | "VERIFIED" | "SUSPENDED";
            /** Format: date-time */
            verifiedAt: string | null;
        };
        JobSkillRequirementDto: {
            skillCode: string;
            skillName: string;
            minLevel: number;
        };
        JobSkillMatchDto: {
            matchedCount: number;
            totalRequired: number;
            eligible: boolean;
        };
        KaryaJobItemDto: {
            hasCover?: boolean;
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            partnerId: string;
            partner: components["schemas"]["PartnerSummaryDto"];
            title: string;
            description: string;
            instructions: string;
            /** @enum {string} */
            deliverableType: "TEXT" | "FILE" | "TEXT_AND_FILE" | "VIDEO";
            acceptanceCriteria: string;
            estimatedMinutes: number;
            /** @example 20000 */
            rewardIdr: string;
            quota: number;
            claimedCount: number;
            remainingSlots: number;
            /** Format: date-time */
            deadlineAt: string;
            revisionLimit: number;
            paymentCommitment: string;
            /** @enum {string} */
            fundingStatus: "UNFUNDED" | "SANDBOX_FUNDED" | "CONFIRMED";
            fundingLabel: string;
            /** @enum {string} */
            status: "DRAFT" | "REVIEW" | "OPEN" | "CLOSED" | "CANCELLED";
            demoOnly: boolean;
            isClaimable: boolean;
            ownedByViewer?: boolean;
            nonEscrowNotice: string;
            revision: number;
            reviewReasonCode: string | null;
            reviewNote: string | null;
            skills: components["schemas"]["JobSkillRequirementDto"][];
            skillMatch?: components["schemas"]["JobSkillMatchDto"];
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        KaryaCursorMetaDto: {
            nextCursor?: string;
        };
        KaryaJobListEnvelopeDto: {
            data: components["schemas"]["KaryaJobItemDto"][];
            meta?: components["schemas"]["KaryaCursorMetaDto"];
        };
        SignedDownloadDto: {
            objectKey: string;
            downloadUrl: string;
            expiresInSeconds: number;
        };
        SignedDownloadEnvelopeDto: {
            data: components["schemas"]["SignedDownloadDto"];
        };
        KaryaJobEnvelopeDto: {
            data: components["schemas"]["KaryaJobItemDto"];
        };
        JobStatusEventDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            actorId: Record<string, never> | null;
            /** @enum {string|null} */
            fromStatus: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "AWAITING_PAYMENT" | "PROOF_SUBMITTED" | "PAID" | "DISPUTED" | "EXPIRED" | "CANCELLED" | null;
            /** @enum {string} */
            toStatus: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "AWAITING_PAYMENT" | "PROOF_SUBMITTED" | "PAID" | "DISPUTED" | "EXPIRED" | "CANCELLED";
            reasonCode: string;
            /** Format: date-time */
            createdAt: string;
        };
        JobSubmissionFileDto: {
            /** Format: uuid */
            id: string;
            objectKey: string;
            mime: string;
            /** @example 102400 */
            sizeBytes: string;
        };
        JobReviewDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            reviewerId: string;
            /** @enum {string} */
            decision: "APPROVE" | "REVISE" | "REJECT";
            reason: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        JobSubmissionDto: {
            /** Format: uuid */
            id: string;
            version: number;
            textBody: string | null;
            /** Format: date-time */
            submittedAt: string;
            files: components["schemas"]["JobSubmissionFileDto"][];
            review: components["schemas"]["JobReviewDto"] | null;
        };
        JobPaymentSummaryDto: {
            /** Format: uuid */
            id: string;
            /** @example 20000 */
            amountIdr: string;
            /** @enum {string} */
            status: "AWAITING" | "PROOF_SUBMITTED" | "CONFIRMED" | "DISPUTED";
            proofObjectKey: string | null;
            /** Format: date-time */
            paidClaimedAt: string | null;
            /** Format: date-time */
            confirmedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        JobDisputeItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            assignmentId: string;
            /** Format: uuid */
            openedBy: string;
            openedByUsername: string;
            /** @enum {string} */
            previousStatus: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "AWAITING_PAYMENT" | "PROOF_SUBMITTED" | "PAID" | "DISPUTED" | "EXPIRED" | "CANCELLED";
            reason: string;
            /** @enum {string} */
            status: "OPEN" | "RESOLVED";
            resolution: string | null;
            /** Format: uuid */
            resolvedBy: Record<string, never> | null;
            /** Format: date-time */
            resolvedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        KaryaAssignmentItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            jobId: string;
            /** Format: uuid */
            partnerId: string;
            partner: components["schemas"]["PartnerSummaryDto"];
            /** Format: uuid */
            workerId: string;
            workerUsername: string;
            /** @enum {string} */
            status: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "AWAITING_PAYMENT" | "PROOF_SUBMITTED" | "PAID" | "DISPUTED" | "EXPIRED" | "CANCELLED";
            titleSnapshot: string;
            instructionsSnapshot: string;
            /** @enum {string} */
            deliverableTypeSnapshot: "TEXT" | "FILE" | "TEXT_AND_FILE" | "VIDEO";
            criteriaSnapshot: string;
            /** @example 20000 */
            rewardSnapshot: string;
            /** Format: date-time */
            deadlineSnapshot: string;
            revisionLimitSnapshot: number;
            paymentCommitmentSnapshot: string;
            demoOnlySnapshot: boolean;
            /** @enum {string} */
            fundingStatusSnapshot: "UNFUNDED" | "SANDBOX_FUNDED" | "CONFIRMED";
            fundingLabel: string;
            nonEscrowNotice: string;
            revisionsUsed: number;
            /** Format: date-time */
            assignedAt: string;
            /** Format: date-time */
            startedAt: string | null;
            /** Format: date-time */
            expiresAt: string | null;
            /** Format: date-time */
            updatedAt: string;
            events?: components["schemas"]["JobStatusEventDto"][];
            submissions?: components["schemas"]["JobSubmissionDto"][];
            payment?: components["schemas"]["JobPaymentSummaryDto"] | null;
            disputes?: components["schemas"]["JobDisputeItemDto"][];
        };
        KaryaAssignmentEnvelopeDto: {
            data: components["schemas"]["KaryaAssignmentItemDto"];
        };
        KaryaAssignmentListEnvelopeDto: {
            data: components["schemas"]["KaryaAssignmentItemDto"][];
            meta?: components["schemas"]["KaryaCursorMetaDto"];
        };
        SubmissionFileInputDto: {
            /** @example karya/assignments/<assignmentId>/submissions/hasil-v1.pdf */
            objectKey: string;
            /** @example application/pdf */
            mime: string;
            sizeBytes: number;
        };
        CreateSubmissionDto: {
            textBody?: string;
            files?: components["schemas"]["SubmissionFileInputDto"][];
        };
        ReviewSubmissionDto: {
            /** @enum {string} */
            decision: "APPROVE" | "REVISE" | "REJECT";
            reason?: string;
        };
        OpenDisputeDto: {
            reason: string;
        };
        JobDisputeEnvelopeDto: {
            data: components["schemas"]["JobDisputeItemDto"];
        };
        SubmitPaymentProofDto: {
            /** @example karya/assignments/<assignmentId>/payment-proof/<uuid>-bukti.png */
            proofObjectKey: string;
            /**
             * @description Nominal IDR bulat dalam bentuk string desimal, wajib sama persis dengan rewardSnapshot.
             * @example 20000
             */
            amountIdr: string;
        };
        KaryaImageObjectDto: {
            objectKey: string;
        };
        KaryaImageUploadEnvelopeDto: {
            data: components["schemas"]["KaryaImageObjectDto"];
        };
        UpdatePartnerLogoDto: {
            logoObjectKey: string;
        };
        PartnerProfileDto: {
            /** Format: uuid */
            id: string;
            displayName: string;
            demoOnly: boolean;
            /** @enum {string} */
            status: "PENDING" | "VERIFIED" | "SUSPENDED";
            /** Format: date-time */
            verifiedAt: string | null;
            hasLogo?: boolean;
            /** Format: uuid */
            ownerId: string;
            ownerUsername: string;
            description: string;
            reviewReasonCode: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        PartnerProfileEnvelopeDto: {
            data: components["schemas"]["PartnerProfileDto"];
        };
        ApplyPartnerProfileDto: {
            logoObjectKey?: string;
            displayName: string;
            description: string;
            /** @default true */
            demoOnly: boolean;
        };
        PartnerDashboardSummaryDto: {
            totalJobs: number;
            openJobs: number;
            inProgressAssignments: number;
            incomingAssignments: number;
        };
        PartnerDashboardSummaryEnvelopeDto: {
            data: components["schemas"]["PartnerDashboardSummaryDto"];
        };
        SkillRequirementInputDto: {
            skillCode: string;
            /** @default 1 */
            minLevel: number;
        };
        CreatePartnerJobDto: {
            coverObjectKey?: string;
            title: string;
            description: string;
            instructions: string;
            /** @enum {string} */
            deliverableType: "TEXT" | "FILE" | "TEXT_AND_FILE" | "VIDEO";
            acceptanceCriteria: string;
            estimatedMinutes: number;
            /**
             * @description Tarif IDR bulat dalam bentuk string desimal tanpa float.
             * @example 20000
             */
            rewardIdr: string;
            quota: number;
            /** Format: date-time */
            deadlineAt: string;
            /** @default 2 */
            revisionLimit: number;
            paymentCommitment: string;
            /** @default true */
            demoOnly: boolean;
            skillRequirements?: components["schemas"]["SkillRequirementInputDto"][];
        };
        UpdatePartnerJobDto: {
            coverObjectKey?: string;
            revision: number;
            title?: string;
            description?: string;
            instructions?: string;
            /** @enum {string} */
            deliverableType?: "TEXT" | "FILE" | "TEXT_AND_FILE" | "VIDEO";
            acceptanceCriteria?: string;
            estimatedMinutes?: number;
            /** @example 20000 */
            rewardIdr?: string;
            quota?: number;
            /** Format: date-time */
            deadlineAt?: string;
            revisionLimit?: number;
            paymentCommitment?: string;
            skillRequirements?: components["schemas"]["SkillRequirementInputDto"][];
        };
        ClosePartnerJobDto: {
            /**
             * @example PARTNER_CLOSED
             * @enum {string}
             */
            reasonCode: "PARTNER_VERIFIED" | "PARTNER_SUSPENDED" | "FUNDING_VERIFIED" | "FUNDING_MISSING" | "TERMS_INCOMPLETE" | "DEADLINE_INVALID" | "POLICY_VIOLATION" | "PARTNER_CLOSED" | "OTHER";
        };
        SkillCategoryDto: {
            code: string;
            name: string;
        };
        AdminKaryaSkillDto: {
            /** Format: uuid */
            id: string;
            code: string;
            name: string;
            category?: string;
            categoryCode: string | null;
            active: boolean;
        };
        SkillCatalogDto: {
            categories: components["schemas"]["SkillCategoryDto"][];
            skills: components["schemas"]["AdminKaryaSkillDto"][];
        };
        SkillCatalogEnvelopeDto: {
            data: components["schemas"]["SkillCatalogDto"];
        };
        SaveSkillCategoryDto: {
            name: string;
        };
        SaveKaryaSkillDto: {
            name: string;
            categoryCode: string;
            active: boolean;
        };
        PartnerListEnvelopeDto: {
            data: components["schemas"]["PartnerProfileDto"][];
            meta?: components["schemas"]["KaryaCursorMetaDto"];
        };
        AdminPartnerDecisionDto: {
            /** @enum {string} */
            decision: "APPROVE" | "SUSPEND";
            /**
             * @example PARTNER_VERIFIED
             * @enum {string}
             */
            reasonCode: "PARTNER_VERIFIED" | "PARTNER_SUSPENDED" | "FUNDING_VERIFIED" | "FUNDING_MISSING" | "TERMS_INCOMPLETE" | "DEADLINE_INVALID" | "POLICY_VIOLATION" | "PARTNER_CLOSED" | "OTHER";
        };
        AdminJobDecisionDto: {
            /** @enum {string} */
            decision: "APPROVE" | "REQUEST_CHANGES" | "CANCEL";
            /** @description The job revision inspected by the reviewer. */
            revision?: number;
            /** @enum {string} */
            fundingStatus?: "UNFUNDED" | "SANDBOX_FUNDED" | "CONFIRMED";
            /**
             * @example FUNDING_VERIFIED
             * @enum {string}
             */
            reasonCode: "PARTNER_VERIFIED" | "PARTNER_SUSPENDED" | "FUNDING_VERIFIED" | "FUNDING_MISSING" | "TERMS_INCOMPLETE" | "DEADLINE_INVALID" | "POLICY_VIOLATION" | "PARTNER_CLOSED" | "OTHER";
            note?: string;
        };
        AdminDisputeItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            assignmentId: string;
            /** Format: uuid */
            openedBy: string;
            openedByUsername: string;
            /** @enum {string} */
            previousStatus: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "AWAITING_PAYMENT" | "PROOF_SUBMITTED" | "PAID" | "DISPUTED" | "EXPIRED" | "CANCELLED";
            reason: string;
            /** @enum {string} */
            status: "OPEN" | "RESOLVED";
            resolution: string | null;
            /** Format: uuid */
            resolvedBy: Record<string, never> | null;
            /** Format: date-time */
            resolvedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** Format: uuid */
            jobId: string;
            jobTitle: string;
            /** @enum {string} */
            assignmentStatus: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "AWAITING_PAYMENT" | "PROOF_SUBMITTED" | "PAID" | "DISPUTED" | "EXPIRED" | "CANCELLED";
            workerUsername: string;
            partnerDisplayName: string;
            /** @example 20000 */
            rewardSnapshot: string;
            demoOnlySnapshot: boolean;
        };
        AdminDisputeListEnvelopeDto: {
            data: components["schemas"]["AdminDisputeItemDto"][];
            meta?: components["schemas"]["KaryaCursorMetaDto"];
        };
        ResolveDisputeDto: {
            /** @enum {string} */
            targetStatus: "PREVIOUS" | "AWAITING_PAYMENT" | "CANCELLED";
            resolution: string;
        };
        AdminDisputeEnvelopeDto: {
            data: components["schemas"]["AdminDisputeItemDto"];
        };
        SignUploadDto: {
            /** @enum {string} */
            purpose: "KARYA_SUBMISSION" | "KARYA_PAYMENT_PROOF";
            /** Format: uuid */
            assignmentId: string;
            /** @example hasil-v1.pdf */
            fileName: string;
            /** @example application/pdf */
            mime: string;
            sizeBytes: number;
        };
        SignedUploadDto: {
            objectKey: string;
            uploadUrl: string;
            token: string;
            /** @description Petunjuk TTL UI dalam detik. Masa berlaku token signed upload aktual diatur oleh penyedia storage. */
            expiresInSeconds: number;
            maxBytes: number;
        };
        SignedUploadEnvelopeDto: {
            data: components["schemas"]["SignedUploadDto"];
        };
        SignDownloadDto: {
            /** Format: uuid */
            assignmentId: string;
            objectKey: string;
        };
        FinanceCategoryItemDto: {
            /** Format: uuid */
            id: string;
            code: string;
            label: string;
            /** @enum {string} */
            direction: "INCOME" | "EXPENSE";
            isGamblingRelated: boolean;
            isSystem: boolean;
        };
        FinanceCategoryListEnvelopeDto: {
            data: components["schemas"]["FinanceCategoryItemDto"][];
        };
        FinanceTransactionCategoryRefDto: {
            /** Format: uuid */
            id: string;
            code: string;
            label: string;
            /** @enum {string} */
            direction: "INCOME" | "EXPENSE";
            isGamblingRelated: boolean;
        };
        FinanceTransactionItemDto: {
            /** Format: uuid */
            id: string;
            category: components["schemas"]["FinanceTransactionCategoryRefDto"];
            /** @enum {string} */
            direction: "INCOME" | "EXPENSE";
            /** @example 250000 */
            amountIdr: string;
            /**
             * Format: date
             * @example 2026-12-03
             */
            occurredOn: string;
            note?: string | null;
            /** @enum {string} */
            sourceType: "MANUAL" | "KARYA" | "DEBT";
            /** Format: uuid */
            sourceId?: string | null;
            /** Format: date-time */
            voidedAt?: string | null;
            voidReason?: string | null;
            /** Format: uuid */
            replacementOf?: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        FinanceCursorMetaDto: {
            nextCursor?: string | null;
        };
        FinanceTransactionListEnvelopeDto: {
            data: components["schemas"]["FinanceTransactionItemDto"][];
            meta: components["schemas"]["FinanceCursorMetaDto"];
        };
        CreateTransactionDto: {
            /** Format: uuid */
            categoryId: string;
            /** @enum {string} */
            direction: "INCOME" | "EXPENSE";
            /**
             * @description Strictly positive integer IDR string without separators or decimals
             * @example 250000
             */
            amountIdr: string;
            /**
             * Format: date
             * @example 2026-12-03
             */
            occurredOn: string;
            note?: string;
        };
        FinanceTransactionEnvelopeDto: {
            data: components["schemas"]["FinanceTransactionItemDto"];
        };
        VoidTransactionDto: {
            reason: string;
            replacement?: components["schemas"]["CreateTransactionDto"];
        };
        VoidTransactionResultDto: {
            voided: components["schemas"]["FinanceTransactionItemDto"];
            replacement?: components["schemas"]["FinanceTransactionItemDto"] | null;
        };
        VoidTransactionEnvelopeDto: {
            data: components["schemas"]["VoidTransactionResultDto"];
        };
        FinanceKaryaImportItemDto: {
            /** Format: uuid */
            paymentId: string;
            /** Format: uuid */
            assignmentId: string;
            titleSnapshot: string;
            /** @example 150000 */
            amountIdr: string;
            /** Format: date-time */
            confirmedAt: string;
            demoOnlySnapshot: boolean;
            canImport: boolean;
            /** Format: uuid */
            importedTransactionId: string | null;
        };
        FinanceKaryaImportListEnvelopeDto: {
            data: components["schemas"]["FinanceKaryaImportItemDto"][];
        };
        ImportKaryaPaymentDto: {
            /** @description Konfirmasi eksplisit pekerja untuk mengimpor pembayaran Karya terkonfirmasi ke catatan keuangan pribadi. Wajib true. */
            confirmImport: boolean;
            /**
             * Format: date
             * @example 2026-12-04
             */
            occurredOn?: string;
            note?: string;
        };
        ImportKaryaPaymentResultDto: {
            transaction: components["schemas"]["FinanceTransactionItemDto"];
            /** Format: uuid */
            paymentId: string;
            /** Format: uuid */
            assignmentId: string;
            alreadyImported: boolean;
        };
        ImportKaryaPaymentEnvelopeDto: {
            data: components["schemas"]["ImportKaryaPaymentResultDto"];
        };
        FinanceCategorySummaryDto: {
            /** Format: uuid */
            categoryId: string;
            categoryCode: string;
            categoryLabel: string;
            /** @enum {string} */
            direction: "INCOME" | "EXPENSE";
            isGamblingRelated: boolean;
            totalIdr: string;
            count: number;
        };
        FinanceSummaryDto: {
            /** Format: date */
            from: string;
            /** Format: date */
            to: string;
            totalIncomeIdr: string;
            totalExpenseIdr: string;
            netCashflowIdr: string;
            isDeficit: boolean;
            gamblingExpenseIdr: string;
            activeCount: number;
            byCategory: components["schemas"]["FinanceCategorySummaryDto"][];
            disclaimer: string;
        };
        FinanceSummaryEnvelopeDto: {
            data: components["schemas"]["FinanceSummaryDto"];
        };
        DebtPaymentItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            debtId: string;
            /** Format: uuid */
            transactionId: string;
            principalIdr: string;
            interestIdr: string;
            feeIdr: string;
            totalPaidIdr: string;
            /** Format: date */
            paidOn: string;
            /** Format: date-time */
            voidedAt?: string | null;
            voidReason?: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        DebtItemDto: {
            /** Format: uuid */
            id: string;
            creditorAlias: string;
            initialAmountIdr: string;
            outstandingIdr: string;
            interestBps?: number | null;
            feesIdr?: string | null;
            /** Format: date */
            dueOn?: string | null;
            /** @enum {string} */
            status: "ACTIVE" | "PAID";
            payments: components["schemas"]["DebtPaymentItemDto"][];
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        DebtListEnvelopeDto: {
            data: components["schemas"]["DebtItemDto"][];
        };
        CreateDebtDto: {
            /** @description Alias kreditur pribadi (bukan nomor rekening atau kredensial). */
            creditorAlias: string;
            /** @example 6000000 */
            initialAmountIdr: string;
            interestBps?: number;
            /** @example 0 */
            feesIdr?: string;
            /**
             * Format: date
             * @example 2027-08-01
             */
            dueOn?: string;
        };
        DebtEnvelopeDto: {
            data: components["schemas"]["DebtItemDto"];
        };
        RecordDebtPaymentDto: {
            /** @example 750000 */
            principalIdr: string;
            /** @example 0 */
            interestIdr?: string;
            /** @example 0 */
            feeIdr?: string;
            /**
             * Format: date
             * @example 2026-12-04
             */
            paidOn: string;
            note?: string;
        };
        DebtPaymentActionResultDto: {
            debt: components["schemas"]["DebtItemDto"];
            payment: components["schemas"]["DebtPaymentItemDto"];
        };
        DebtPaymentActionEnvelopeDto: {
            data: components["schemas"]["DebtPaymentActionResultDto"];
        };
        VoidFinanceRecordDto: {
            reason: string;
        };
        DebtProjectionDto: {
            /** Format: uuid */
            debtId: string;
            /** @enum {string} */
            projectionKind: "PAID" | "BUDGET_DEFICIT" | "PRINCIPAL_ONLY_NO_INTEREST" | "INTEREST_NOT_PROJECTED";
            isEstimate: boolean;
            isDeficit: boolean;
            outstandingIdr: string;
            availableIdr: string;
            estimatedMonths?: number | null;
            label: string;
            disclaimer: string;
            supportReferral?: string | null;
        };
        DebtProjectionEnvelopeDto: {
            data: components["schemas"]["DebtProjectionDto"];
        };
        GoalAllocationItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            goalId: string;
            amountIdr: string;
            /** Format: date */
            allocatedOn: string;
            /** Format: date-time */
            voidedAt?: string | null;
            voidReason?: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        FinancialGoalItemDto: {
            /** Format: uuid */
            id: string;
            name: string;
            targetIdr: string;
            /** @enum {string} */
            status: "ACTIVE" | "ARCHIVED";
            allocatedTotalIdr: string;
            remainingIdr: string;
            displayPercent: number;
            rawPercent: number;
            isTargetReached: boolean;
            allocations: components["schemas"]["GoalAllocationItemDto"][];
            disclaimer: string;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        FinancialGoalListEnvelopeDto: {
            data: components["schemas"]["FinancialGoalItemDto"][];
        };
        CreateFinancialGoalDto: {
            name: string;
            /** @example 3000000 */
            targetIdr: string;
        };
        FinancialGoalEnvelopeDto: {
            data: components["schemas"]["FinancialGoalItemDto"];
        };
        UpdateFinancialGoalDto: {
            name?: string;
            /** @example 3000000 */
            targetIdr?: string;
            /** @enum {string} */
            status?: "ACTIVE" | "ARCHIVED";
        };
        RecordGoalAllocationDto: {
            /** @example 500000 */
            amountIdr: string;
            /**
             * Format: date
             * @example 2026-12-04
             */
            allocatedOn: string;
        };
        GoalAllocationActionResultDto: {
            goal: components["schemas"]["FinancialGoalItemDto"];
            allocation: components["schemas"]["GoalAllocationItemDto"];
        };
        GoalAllocationActionEnvelopeDto: {
            data: components["schemas"]["GoalAllocationActionResultDto"];
        };
        PaydayPlanItemDto: {
            /** Format: uuid */
            id: string;
            label: string;
            /** @example 1500000 */
            targetIdr: string;
            sortOrder: number;
            active: boolean;
            checked: boolean;
            /** Format: date-time */
            completedAt?: string | null;
        };
        PaydayOverviewDto: {
            hasPlan: boolean;
            /** @example 2026-12 */
            cycleMonth: string;
            /**
             * Format: date
             * @example 2026-12-09
             */
            localToday: string;
            paydayDay?: number | null;
            /** Format: date */
            effectivePaydayDate?: string | null;
            isPaydayWindow: boolean;
            reminderOptIn: boolean;
            note?: string | null;
            items: components["schemas"]["PaydayPlanItemDto"][];
            completedCount: number;
            totalActiveCount: number;
            /** @example 1500000 */
            completedTargetIdr: string;
            /** @example 2000000 */
            totalTargetIdr: string;
            disclaimer: string;
            /** Format: date-time */
            updatedAt?: string | null;
        };
        PaydayOverviewEnvelopeDto: {
            data: components["schemas"]["PaydayOverviewDto"];
        };
        PaydayPlanItemInputDto: {
            /**
             * Format: uuid
             * @description ID item eksisting bila memperbarui item lama; kosongkan untuk membuat item baru.
             */
            id?: string;
            /** @example Kebutuhan pokok rumah tangga */
            label: string;
            /** @example 1500000 */
            targetIdr: string;
        };
        UpsertPaydayPlanDto: {
            /** @example 25 */
            paydayDay: number;
            /** @example true */
            reminderOptIn: boolean;
            /** @description Catatan pribadi opsional (dienkripsi AES-256-GCM). Kirim kosong untuk menghapus catatan. */
            note?: string;
            items: components["schemas"]["PaydayPlanItemInputDto"][];
        };
        TogglePaydayItemDto: {
            checked: boolean;
        };
        SignReportEvidenceUploadDto: {
            fileName: string;
            /** @enum {string} */
            mime: "application/pdf" | "image/jpeg" | "image/png";
            sizeBytes: number;
        };
        ReportSignedUploadDto: {
            objectKey: string;
            uploadUrl: string;
            token: string;
            expiresInSeconds: number;
            maxBytes: number;
        };
        ReportSignedUploadEnvelopeDto: {
            data: components["schemas"]["ReportSignedUploadDto"];
        };
        ReportEvidenceInputDto: {
            objectKey: string;
            /** @enum {string} */
            mime: "application/pdf" | "image/jpeg" | "image/png";
            sizeBytes: number;
        };
        CreateGamblingReportDto: {
            /** @enum {string} */
            category: "SITE_URL" | "SOCIAL_ACCOUNT" | "PROMO_CONTENT" | "BANK_OR_EWALLET_ACCOUNT";
            /** @example Website */
            platform: string;
            /** @description Teks biasa target yang dilaporkan (tidak pernah di-fetch dan tidak menjadi hyperlink). */
            target: string;
            description?: string;
            /** Format: date-time */
            observedAt: string;
            /**
             * @description Khusus Guest: aktifkan untuk menerima token pelacakan sekali pakai.
             * @default true
             */
            enableTracking: boolean;
            /** @description Khusus pengguna login; ditolak (422) bila dikirim oleh Guest. */
            evidences?: components["schemas"]["ReportEvidenceInputDto"][];
        };
        OfficialReportChannelDto: {
            /** @enum {string} */
            code: "ADUAN_KONTEN" | "CEK_REKENING";
            name: string;
            /** Format: uri */
            url: string;
            guidance: string;
        };
        ReportEvidenceItemDto: {
            /** Format: uuid */
            id: string;
            mime: string;
            sizeBytes: number;
            /** Format: date-time */
            uploadedAt: string;
        };
        ReportStatusHistoryItemDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string|null} */
            fromStatus: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED" | null;
            /** @enum {string} */
            toStatus: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED";
            /** @enum {string} */
            reasonCode: "INCOMPLETE_DETAILS" | "NOT_GAMBLING_RELATED" | "DUPLICATE_MERGED" | "READY_FOR_OFFICIAL_CHANNEL" | "FORWARDED_WITH_REFERENCE" | "EXTERNAL_STATUS_RECEIVED" | "INVALID_OR_ABUSE" | "OTHER";
            /** Format: date-time */
            createdAt: string;
        };
        CreateGamblingReportResultDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            reporterType: "USER" | "GUEST";
            trackingEnabled: boolean;
            /** @enum {string} */
            category: "SITE_URL" | "SOCIAL_ACCOUNT" | "PROMO_CONTENT" | "BANK_OR_EWALLET_ACCOUNT";
            platform: string;
            /** @description Target dalam format teks non-klik (defanged). */
            targetDisplay: string;
            description: string | null;
            /** Format: date-time */
            observedAt: string;
            /** @enum {string} */
            status: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED";
            revision: number;
            /** @enum {string|null} */
            forwardingChannel: "ADUAN_KONTEN" | "CEK_REKENING" | "SELF_REPORTED_OFFICIAL" | null;
            officialReference: string | null;
            /** @description Ringkasan teks biasa non-klik tanpa URL aktif untuk disalin ke kanal resmi. */
            safeSummary: string;
            officialChannel: components["schemas"]["OfficialReportChannelDto"];
            nonRewardNotice: string;
            evidences: components["schemas"]["ReportEvidenceItemDto"][];
            statusHistories: components["schemas"]["ReportStatusHistoryItemDto"][];
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** @description Token pelacakan Guest 256-bit yang hanya dikembalikan satu kali saat pembuatan awal. */
            guestTrackingToken: string | null;
        };
        CreateGamblingReportEnvelopeDto: {
            data: components["schemas"]["CreateGamblingReportResultDto"];
        };
        GamblingReportSummaryItemDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            category: "SITE_URL" | "SOCIAL_ACCOUNT" | "PROMO_CONTENT" | "BANK_OR_EWALLET_ACCOUNT";
            platform: string;
            /** @description Target dalam format teks non-klik (defanged). */
            targetDisplay: string;
            /** @enum {string} */
            status: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED";
            revision: number;
            /** Format: date-time */
            observedAt: string;
            /** @enum {string|null} */
            forwardingChannel: "ADUAN_KONTEN" | "CEK_REKENING" | "SELF_REPORTED_OFFICIAL" | null;
            officialChannel: components["schemas"]["OfficialReportChannelDto"];
            evidenceCount: number;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        ReportCursorMetaDto: {
            nextCursor?: string;
        };
        GamblingReportSummaryListEnvelopeDto: {
            data: components["schemas"]["GamblingReportSummaryItemDto"][];
            meta?: components["schemas"]["ReportCursorMetaDto"];
        };
        GamblingReportDetailDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            reporterType: "USER" | "GUEST";
            trackingEnabled: boolean;
            /** @enum {string} */
            category: "SITE_URL" | "SOCIAL_ACCOUNT" | "PROMO_CONTENT" | "BANK_OR_EWALLET_ACCOUNT";
            platform: string;
            /** @description Target dalam format teks non-klik (defanged). */
            targetDisplay: string;
            description: string | null;
            /** Format: date-time */
            observedAt: string;
            /** @enum {string} */
            status: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED";
            revision: number;
            /** @enum {string|null} */
            forwardingChannel: "ADUAN_KONTEN" | "CEK_REKENING" | "SELF_REPORTED_OFFICIAL" | null;
            officialReference: string | null;
            /** @description Ringkasan teks biasa non-klik tanpa URL aktif untuk disalin ke kanal resmi. */
            safeSummary: string;
            officialChannel: components["schemas"]["OfficialReportChannelDto"];
            nonRewardNotice: string;
            evidences: components["schemas"]["ReportEvidenceItemDto"][];
            statusHistories: components["schemas"]["ReportStatusHistoryItemDto"][];
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        GamblingReportDetailEnvelopeDto: {
            data: components["schemas"]["GamblingReportDetailDto"];
        };
        ReportSignedDownloadDto: {
            objectKey: string;
            downloadUrl: string;
            expiresInSeconds: number;
        };
        ReportSignedDownloadEnvelopeDto: {
            data: components["schemas"]["ReportSignedDownloadDto"];
        };
        ModerationGamblingReportItemDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            reporterType: "USER" | "GUEST";
            trackingEnabled: boolean;
            /** @enum {string} */
            category: "SITE_URL" | "SOCIAL_ACCOUNT" | "PROMO_CONTENT" | "BANK_OR_EWALLET_ACCOUNT";
            platform: string;
            /** @description Target dalam format teks non-klik (defanged). */
            targetDisplay: string;
            description: string | null;
            /** Format: date-time */
            observedAt: string;
            /** @enum {string} */
            status: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED";
            revision: number;
            /** @enum {string|null} */
            forwardingChannel: "ADUAN_KONTEN" | "CEK_REKENING" | "SELF_REPORTED_OFFICIAL" | null;
            officialReference: string | null;
            /** @description Ringkasan teks biasa non-klik tanpa URL aktif untuk disalin ke kanal resmi. */
            safeSummary: string;
            officialChannel: components["schemas"]["OfficialReportChannelDto"];
            nonRewardNotice: string;
            evidences: components["schemas"]["ReportEvidenceItemDto"][];
            statusHistories: components["schemas"]["ReportStatusHistoryItemDto"][];
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
            /** @description Jumlah laporan dengan target_hash yang sama (hanya untuk moderasi, tanpa membuka pelapor lain). */
            duplicateCount: number;
            /** @description True jika laporan ini dibuat oleh moderator yang sedang melihat antrean (tidak boleh memoderasi laporan sendiri). */
            isOwnReport: boolean;
        };
        ModerationGamblingReportListEnvelopeDto: {
            data: components["schemas"]["ModerationGamblingReportItemDto"][];
            meta?: components["schemas"]["ReportCursorMetaDto"];
        };
        TransitionGamblingReportDto: {
            revision: number;
            /** @enum {string} */
            toStatus: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED";
            /** @enum {string} */
            reasonCode: "INCOMPLETE_DETAILS" | "NOT_GAMBLING_RELATED" | "DUPLICATE_MERGED" | "READY_FOR_OFFICIAL_CHANNEL" | "FORWARDED_WITH_REFERENCE" | "EXTERNAL_STATUS_RECEIVED" | "INVALID_OR_ABUSE" | "OTHER";
            /** @enum {string} */
            forwardingChannel?: "ADUAN_KONTEN" | "CEK_REKENING" | "SELF_REPORTED_OFFICIAL";
            officialReference?: string;
        };
        ProfessionalItemDto: {
            /** Format: uuid */
            id: string;
            displayName: string;
            /** @enum {string} */
            category: "PSYCHOLOGIST" | "COUNSELOR" | "FINANCIAL_ADVISOR";
            specialties: string[];
            serviceScope: string;
            bio: string;
            demoOnly: boolean;
            /** Format: date-time */
            verifiedAt: string | null;
            openSlotCount: number;
            sandboxNotice: string;
            nonClinicalNotice: string;
        };
        ProfessionalListEnvelopeDto: {
            data: components["schemas"]["ProfessionalItemDto"][];
        };
        AvailabilitySlotItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            professionalId: string;
            /** Format: date-time */
            startsAt: string;
            /** Format: date-time */
            endsAt: string;
            /** @enum {string} */
            kind: "FREE_INTRO" | "PAID_EXTERNAL";
            feeIdr: string | null;
            /** @enum {string} */
            status: "OPEN" | "HELD" | "BOOKED" | "CLOSED";
            demoOnly: boolean;
        };
        AvailabilitySlotListEnvelopeDto: {
            data: components["schemas"]["AvailabilitySlotItemDto"][];
        };
        CreateAvailabilitySlotDto: {
            /**
             * Format: uuid
             * @description Wajib diisi saat ADMIN menambah slot untuk profil profesional Mode Sandbox (user_id null); diabaikan/harus cocok untuk peran PROFESSIONAL.
             */
            professionalId?: string;
            /**
             * Format: date-time
             * @example 2026-12-12T03:00:00Z
             */
            startsAt: string;
            /**
             * Format: date-time
             * @example 2026-12-12T03:30:00Z
             */
            endsAt: string;
            /**
             * @default FREE_INTRO
             * @enum {string}
             */
            kind: "FREE_INTRO" | "PAID_EXTERNAL";
            /**
             * @description Tarif eksternal indikatif dalam IDR bulat (0/kosong untuk FREE_INTRO; Pulih tidak memproses pembayaran).
             * @example 0
             */
            feeIdr?: string;
        };
        AvailabilitySlotEnvelopeDto: {
            data: components["schemas"]["AvailabilitySlotItemDto"];
        };
        CreateAppointmentDto: {
            /** Format: uuid */
            slotId: string;
            note?: string;
        };
        AppointmentProfessionalSummaryDto: {
            /** Format: uuid */
            id: string;
            displayName: string;
            /** @enum {string} */
            category: "PSYCHOLOGIST" | "COUNSELOR" | "FINANCIAL_ADVISOR";
            demoOnly: boolean;
        };
        AppointmentItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            slotId: string;
            /** Format: uuid */
            userId: string;
            /** @enum {string} */
            status: "REQUESTED" | "CONFIRMED" | "COMPLETED" | "REJECTED" | "CANCELLED" | "NO_SHOW" | "EXPIRED";
            demoOnly: boolean;
            note: string | null;
            cancelReason: string | null;
            /** Format: uuid */
            supersedesId: string | null;
            professional: components["schemas"]["AppointmentProfessionalSummaryDto"];
            slot: components["schemas"]["AvailabilitySlotItemDto"];
            /** Format: uuid */
            conversationId: string | null;
            /** Format: date-time */
            requestedAt: string;
            /** Format: date-time */
            confirmedAt: string | null;
            /** Format: date-time */
            cancelledAt: string | null;
            /** Format: date-time */
            completedAt: string | null;
            /** Format: date-time */
            expiresAt: string | null;
            sandboxNotice: string;
            nonClinicalNotice: string;
        };
        AppointmentEnvelopeDto: {
            data: components["schemas"]["AppointmentItemDto"];
        };
        AppointmentListEnvelopeDto: {
            data: components["schemas"]["AppointmentItemDto"][];
        };
        CancelAppointmentDto: {
            reason?: string;
        };
        RescheduleAppointmentDto: {
            /** Format: uuid */
            newSlotId: string;
            note?: string;
        };
        ConversationParticipantDto: {
            /** Format: uuid */
            userId: string;
            username: string;
            roleLabel: string;
        };
        ConversationReadAnchorDto: {
            /** Format: uuid */
            messageId: string;
            /** Format: date-time */
            createdAt: string;
        };
        ConversationItemDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            kind: "JOB" | "CONSULTATION";
            /** Format: uuid */
            assignmentId: string | null;
            /** Format: uuid */
            appointmentId: string | null;
            contextTitle: string;
            /** @enum {string} */
            status: "OPEN" | "READ_ONLY" | "CLOSED";
            canWrite: boolean;
            unreadCount: number;
            lastMessageAt: string | null;
            participants: components["schemas"]["ConversationParticipantDto"][];
            peerReadThrough?: components["schemas"]["ConversationReadAnchorDto"];
            createdAt: string;
            updatedAt: string;
        };
        ConversationEnvelopeDto: {
            data: components["schemas"]["ConversationItemDto"];
        };
        ConversationListEnvelopeDto: {
            data: components["schemas"]["ConversationItemDto"][];
        };
        MessagePhotoDto: {
            /** @enum {string} */
            mimeType: "image/jpeg" | "image/png";
        };
        MessageItemDto: {
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            conversationId: string;
            /** Format: uuid */
            senderId: string;
            senderUsername: string;
            /** Format: uuid */
            clientMessageId: string;
            text: string;
            isMine: boolean;
            createdAt: string;
            /** Format: date-time */
            editedAt?: string;
            /** Format: date-time */
            removedAt?: string;
            photo?: components["schemas"]["MessagePhotoDto"];
        };
        MessageListMetaDto: {
            hasMore: boolean;
            nextCursor?: string;
            prevCursor?: string;
        };
        MessageListEnvelopeDto: {
            data: components["schemas"]["MessageItemDto"][];
            meta: components["schemas"]["MessageListMetaDto"];
        };
        SendMessageDto: {
            text: string;
            /** Format: uuid */
            clientMessageId: string;
        };
        MessageEnvelopeDto: {
            data: components["schemas"]["MessageItemDto"];
        };
        MessagePhotoUrlDto: {
            /** Format: uri */
            url: string;
            expiresIn: number;
        };
        MessagePhotoUrlEnvelopeDto: {
            data: components["schemas"]["MessagePhotoUrlDto"];
        };
        EditMessageDto: {
            text: string;
        };
        MarkConversationReadDto: {
            /** Format: uuid */
            lastReadMessageId: string;
        };
        ReadReceiptDto: {
            /** Format: uuid */
            conversationId: string;
            /** Format: uuid */
            lastReadMessageId: string;
            markedAt: string;
        };
        ReadReceiptEnvelopeDto: {
            data: components["schemas"]["ReadReceiptDto"];
        };
        NotificationItemDto: {
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            type: "MESSAGE_RECEIVED" | "CONSULTATION_REQUESTED" | "CONSULTATION_CONFIRMED" | "CONSULTATION_CANCELLED" | "CONSULTATION_COMPLETED" | "KARYA_SUBMISSION_REVIEWED" | "KARYA_PAYMENT_CLAIMED" | "KARYA_PAYMENT_CONFIRMED" | "REPORT_STATUS_UPDATED";
            entityType: string;
            /** Format: uuid */
            entityId: string | null;
            title: string;
            body: string;
            actionHref: string | null;
            /** Format: date-time */
            readAt: string | null;
            /** Format: date-time */
            createdAt: string;
        };
        NotificationListMetaDto: {
            unreadCount: number;
            hasMore: boolean;
            nextCursor?: string;
        };
        NotificationListEnvelopeDto: {
            data: components["schemas"]["NotificationItemDto"][];
            meta: components["schemas"]["NotificationListMetaDto"];
        };
        NotificationReadAllDto: {
            markedCount: number;
            /** Format: date-time */
            markedAt: string;
        };
        NotificationReadAllEnvelopeDto: {
            data: components["schemas"]["NotificationReadAllDto"];
        };
        NotificationEnvelopeDto: {
            data: components["schemas"]["NotificationItemDto"];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    HealthController_getHealth: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Liveness only, never touches the database. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    UsersController_bootstrap: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["BootstrapProfileDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileEnvelopeDto"];
                };
            };
        };
    };
    UsersController_getMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileEnvelopeDto"];
                };
            };
            /** @description PROFILE_SETUP_REQUIRED for a verified identity without a profile. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileSetupRequiredEnvelopeDto"];
                };
            };
        };
    };
    UsersController_updateMe: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateProfileDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfileEnvelopeDto"];
                };
            };
        };
    };
    ConsentController_documents: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConsentDocumentsEnvelopeDto"];
                };
            };
            /** @description Required consent documents are unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConsentDocumentsUnavailableEnvelopeDto"];
                };
            };
        };
    };
    ConsentController_optionalVersions: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OptionalConsentVersionsEnvelopeDto"];
                };
            };
        };
    };
    ConsentController_list: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConsentListEnvelopeDto"];
                };
            };
        };
    };
    ConsentController_record: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecordConsentDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConsentEnvelopeDto"];
                };
            };
        };
    };
    EducationController_categories: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ArticleCategoriesEnvelopeDto"];
                };
            };
        };
    };
    EducationController_list: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                category?: string;
                search?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PublicArticlesEnvelopeDto"];
                };
            };
        };
    };
    EducationController_detail: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                slug: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PublicArticleEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_list: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "DRAFT" | "PENDING_REVIEW" | "REVISION_REQUIRED" | "REJECTED" | "PUBLISHED" | "ARCHIVED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticlesEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_create: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateArticleDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticleEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_detail: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticleWithHistoryEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_update: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateArticleDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticleEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_submit: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ArticleRevisionDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticleEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_review: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReviewArticleDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticleEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_publish: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PublishArticleDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticleEnvelopeDto"];
                };
            };
        };
    };
    EditorialController_archive: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ArchiveArticleDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EditorialArticleEnvelopeDto"];
                };
            };
        };
    };
    RecoveryController_list: {
        parameters: {
            query: {
                from: string;
                to: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CheckinListEnvelopeDto"];
                };
            };
        };
    };
    RecoveryController_summary: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RecoverySummaryEnvelopeDto"];
                };
            };
        };
    };
    RecoveryController_save: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                localDate: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PutCheckinDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CheckinSaveEnvelopeDto"];
                };
            };
        };
    };
    DashboardController_summary: {
        parameters: {
            query?: {
                windowDays?: 7 | 30 | 60 | 90;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DashboardEnvelopeDto"];
                };
            };
        };
    };
    InterventionController_templates: {
        parameters: {
            query?: {
                trigger?: "MONEY_STRESS" | "STRESS" | "BOREDOM" | "PEER_INVITATION" | "OTHER";
                urgeLevel?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InterventionTemplatesEnvelopeDto"];
                };
            };
        };
    };
    InterventionController_listSessions: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InterventionSessionsListEnvelopeDto"];
                };
            };
        };
    };
    InterventionController_createSession: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateInterventionSessionDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InterventionSessionEnvelopeDto"];
                };
            };
        };
    };
    ScreeningController_currentInstrument: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CurrentScreeningInstrumentEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_status: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CommunityStatusEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_listCircles: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CircleListEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_joinCircle: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CircleEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_leaveCircle: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CircleEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_listPosts: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                category?: "JOURNEY" | "SUPPORT" | "MILESTONE" | "PRODUCTIVITY";
                bookmarkedOnly?: boolean;
                /** @description Filter thread Recovery Circle aktif (D-037). Kosongkan untuk feed umum Ruang Cerita. */
                circleId?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostListEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_createPost: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreatePostDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_listMyPosts: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostListEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_getPost: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_deletePost: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_updatePost: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdatePostDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PostEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_listComments: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CommentListEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_createComment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateCommentDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CommentEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_addSupport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupportStateEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_removeSupport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupportStateEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_addBookmark: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BookmarkStateEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_removeBookmark: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BookmarkStateEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_listBlocks: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BlockListEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_blockUser: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BlockStateEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_unblockUser: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                userId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BlockStateEnvelopeDto"];
                };
            };
        };
    };
    CommunityController_createReport: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateReportDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReportEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_queue: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                scope?: "POST" | "COMMENT" | "REPORT";
                status?: "PENDING" | "APPROVED" | "REJECTED" | "REMOVED" | "OPEN" | "RESOLVED" | "DISMISSED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ModerationQueueEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_decideCase: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                targetId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ModerationDecisionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ModerationDecisionEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_dismissReport: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DismissReportDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReportDismissEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_listSanctions: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                userId?: string;
                activeOnly?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SanctionListEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_createSanction: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateSanctionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SanctionEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_revokeSanction: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RevokeSanctionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SanctionEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_getCommunityWriteFlag: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CommunityWriteFlagEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_updateCommunityWriteFlag: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateCommunityWriteFlagDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CommunityWriteFlagEnvelopeDto"];
                };
            };
        };
    };
    ModerationController_listAuditLogs: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                entityType?: "post" | "comment" | "content_report" | "sanction" | "feature_flag";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ModerationAuditListEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_getLevel: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaLevelEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_setLevelVisibility: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SetKaryaLevelVisibilityDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaLevelEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_getEarnings: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaEarningsEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_listSkills: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SkillListEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_listMySkills: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserSkillListEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_upsertMySkill: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                skillCode: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpsertUserSkillDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserSkillEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_deleteMySkill: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                skillCode: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeleteUserSkillEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_listOpenJobs: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                sort?: "NEWEST" | "OLDEST" | "PRICE_ASC" | "PRICE_DESC" | "DURATION_ASC" | "DURATION_DESC";
                q?: string;
                skillCode?: string;
                demoOnly?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobListEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_getJobCover: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SignedDownloadEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_getOpenJob: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_claimJob: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_listAssignments: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                roleView?: "WORKER" | "PARTNER";
                jobId?: string;
                status?: "ASSIGNED" | "IN_PROGRESS" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUESTED" | "APPROVED" | "AWAITING_PAYMENT" | "PROOF_SUBMITTED" | "PAID" | "DISPUTED" | "EXPIRED" | "CANCELLED";
                stage?: "ACTIVE" | "REVIEW" | "COMPLETE";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentListEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_getAssignment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_startAssignment: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_createSubmission: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateSubmissionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_reviewSubmission: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ReviewSubmissionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_openDispute: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["OpenDisputeDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["JobDisputeEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_submitPaymentProof: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SubmitPaymentProofDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentEnvelopeDto"];
                };
            };
        };
    };
    KaryaController_confirmPayment: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaAssignmentEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_uploadImage: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** @enum {string} */
                    kind: "PARTNER_LOGO" | "JOB_COVER";
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaImageUploadEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_getLogo: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SignedDownloadEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_updateLogo: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdatePartnerLogoDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PartnerProfileEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_getMyProfile: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PartnerProfileEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_applyProfile: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ApplyPartnerProfileDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PartnerProfileEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_getPartnerSummary: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PartnerDashboardSummaryEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_listPartnerJobs: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "DRAFT" | "REVIEW" | "OPEN" | "CLOSED" | "CANCELLED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobListEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_createJob: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreatePartnerJobDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_getPartnerJob: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_updateJob: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdatePartnerJobDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_submitForReview: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobEnvelopeDto"];
                };
            };
        };
    };
    PartnerController_closeJob: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ClosePartnerJobDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_getSkillCatalog: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SkillCatalogEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_saveSkillCategory: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                code: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SaveSkillCategoryDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SkillCatalogEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_saveSkill: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                code: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SaveKaryaSkillDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SkillCatalogEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_listPartners: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "PENDING" | "VERIFIED" | "SUSPENDED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PartnerListEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_decidePartner: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AdminPartnerDecisionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PartnerProfileEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_listJobs: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "DRAFT" | "REVIEW" | "OPEN" | "CLOSED" | "CANCELLED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobListEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_decideJob: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AdminJobDecisionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["KaryaJobEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_listDisputes: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "OPEN" | "RESOLVED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminDisputeListEnvelopeDto"];
                };
            };
        };
    };
    AdminKaryaController_resolveDispute: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ResolveDisputeDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminDisputeEnvelopeDto"];
                };
            };
        };
    };
    UploadsController_signUpload: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignUploadDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SignedUploadEnvelopeDto"];
                };
            };
        };
    };
    UploadsController_signDownload: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignDownloadDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SignedDownloadEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_listCategories: {
        parameters: {
            query?: {
                direction?: "INCOME" | "EXPENSE";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinanceCategoryListEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_listTransactions: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
                direction?: "INCOME" | "EXPENSE";
                categoryId?: string;
                includeVoided?: boolean;
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinanceTransactionListEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_createTransaction: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateTransactionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinanceTransactionEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_voidTransaction: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["VoidTransactionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VoidTransactionEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_listImportableKaryaPayments: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinanceKaryaImportListEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_importKaryaPayment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                paymentId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ImportKaryaPaymentDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ImportKaryaPaymentEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_getSummary: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinanceSummaryEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_listDebts: {
        parameters: {
            query?: {
                status?: "ACTIVE" | "PAID";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtListEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_createDebt: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateDebtDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_recordDebtPayment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecordDebtPaymentDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtPaymentActionEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_voidDebtPayment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
                paymentId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["VoidFinanceRecordDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtPaymentActionEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_getDebtProjection: {
        parameters: {
            query?: {
                monthlyAllocationIdr?: string;
                monthlyIncomeIdr?: string;
                essentialsIdr?: string;
                reserveIdr?: string;
                mandatoryObligationsIdr?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DebtProjectionEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_listGoals: {
        parameters: {
            query?: {
                status?: "ACTIVE" | "ARCHIVED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinancialGoalListEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_createGoal: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateFinancialGoalDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinancialGoalEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_updateGoal: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateFinancialGoalDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FinancialGoalEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_recordGoalAllocation: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RecordGoalAllocationDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GoalAllocationActionEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_voidGoalAllocation: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
                allocationId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["VoidFinanceRecordDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GoalAllocationActionEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_getPayday: {
        parameters: {
            query?: {
                /** @description Siklus bulanan format YYYY-MM (default bulan lokal timezone profil). */
                cycleMonth?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaydayOverviewEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_upsertPaydayPlan: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpsertPaydayPlanDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaydayOverviewEnvelopeDto"];
                };
            };
        };
    };
    FinanceController_togglePaydayItem: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                cycleMonth: string;
                itemId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TogglePaydayItemDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaydayOverviewEnvelopeDto"];
                };
            };
        };
    };
    ReportingController_signUpload: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignReportEvidenceUploadDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReportSignedUploadEnvelopeDto"];
                };
            };
        };
    };
    ReportingController_create: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateGamblingReportDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CreateGamblingReportEnvelopeDto"];
                };
            };
        };
    };
    ReportingController_listMine: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GamblingReportSummaryListEnvelopeDto"];
                };
            };
        };
    };
    ReportingController_getDetail: {
        parameters: {
            query?: never;
            header?: {
                /** @description Token pelacakan yang ditampilkan sekali saat laporan tamu dibuat. Wajib jika tanpa token Bearer. */
                "X-Report-Token"?: string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GamblingReportDetailEnvelopeDto"];
                };
            };
        };
    };
    ReportingController_signEvidenceDownload: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                evidenceId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReportSignedDownloadEnvelopeDto"];
                };
            };
        };
    };
    ModerationReportingController_listQueue: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "SUBMITTED" | "UNDER_REVIEW" | "NEEDS_INFO" | "READY_TO_REPORT" | "FORWARDED" | "EXTERNAL_UPDATE" | "REJECTED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ModerationGamblingReportListEnvelopeDto"];
                };
            };
        };
    };
    ModerationReportingController_transition: {
        parameters: {
            query?: never;
            header: {
                /** @description UUID v4 */
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TransitionGamblingReportDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GamblingReportDetailEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_listProfessionals: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProfessionalListEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_listProfessionalSlots: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AvailabilitySlotListEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_createSlot: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateAvailabilitySlotDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AvailabilitySlotEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_listAppointments: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentListEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_createAppointment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateAppointmentDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_confirmAppointment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_cancelAppointment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CancelAppointmentDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_rescheduleAppointment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RescheduleAppointmentDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentEnvelopeDto"];
                };
            };
        };
    };
    ConsultationController_completeAppointment: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AppointmentEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_openForAssignment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                assignmentId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConversationEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_listConversations: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConversationListEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_listMessages: {
        parameters: {
            query?: {
                limit?: number;
                /** @description Cursor maju untuk polling pesan lebih baru daripada cursor. Tidak boleh dipakai bersamaan dengan before. */
                cursor?: string;
                /** @description Cursor mundur untuk memuat riwayat pesan lebih lama sebelum cursor. Tanpa cursor/before, endpoint mengembalikan pesan terbaru. */
                before?: string;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MessageListEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_sendMessage: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SendMessageDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MessageEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_sendMessagePhoto: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: uuid */
                    clientMessageId: string;
                    text?: string;
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MessageEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_getMessage: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                messageId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MessageEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_retractMessage: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                messageId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MessageEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_editMessage: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                messageId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["EditMessageDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MessageEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_getMessagePhoto: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
                messageId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MessagePhotoUrlEnvelopeDto"];
                };
            };
        };
    };
    MessagingController_markRead: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MarkConversationReadDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReadReceiptEnvelopeDto"];
                };
            };
        };
    };
    NotificationsController_list: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                unreadOnly?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationListEnvelopeDto"];
                };
            };
        };
    };
    NotificationsController_markAllRead: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationReadAllEnvelopeDto"];
                };
            };
        };
    };
    NotificationsController_markRead: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["NotificationEnvelopeDto"];
                };
            };
        };
    };
}
