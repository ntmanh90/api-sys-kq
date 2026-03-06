export const openApiYamlDocument = `openapi: 3.0.3
info:
  title: Test - System Admin API (api-sys)
  version: 1.0.0
servers:
  - url: http://127.0.0.1:8787/v1
tags:
  - name: Health
  - name: Auth
  - name: Stores
  - name: Leads
  - name: Menu
  - name: Promotions
  - name: MessageTemplates
  - name: StoreImages
  - name: Uploads
components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  schemas:
    ApiError:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message]
          properties:
            code:
              type: string
            message:
              type: string
            details:
              type: array
              nullable: true
              items:
                type: object
                properties:
                  field:
                    type: string
                  rule:
                    type: string
                  message:
                    type: string
                  value:
                    type: string
                    nullable: true
    MetaPage:
      type: object
      required: [page, pageSize, total]
      properties:
        page:
          type: integer
        pageSize:
          type: integer
        total:
          type: integer
    PlanType:
      type: string
      enum: [standard, plus]
    StoreStatus:
      type: string
      enum: [active, suspended]
    LeadStatus:
      type: string
      enum: [new, contacted, converted, rejected]
    Me:
      type: object
      required: [id, email, role]
      properties:
        id:
          type: string
        email:
          type: string
          format: email
        role:
          type: string
          enum: [sys_admin, sys_support]
    StoreSysView:
      type: object
      required: [id, name, slug, publicId, plan_type, status, created_at, updated_at]
      properties:
        id:
          type: string
        name:
          type: string
        slug:
          type: string
        publicId:
          type: string
        plan_type:
          $ref: '#/components/schemas/PlanType'
        plus_start_date:
          type: string
          nullable: true
        plus_end_date:
          type: string
          nullable: true
        status:
          $ref: '#/components/schemas/StoreStatus'
        owner_email:
          type: string
          nullable: true
          format: email
        public_url:
          type: string
        created_at:
          type: string
        updated_at:
          type: string
        description:
          type: string
          nullable: true
          maxLength: 300
        phone:
          type: string
          nullable: true
          maxLength: 15
          pattern: ^\\+84\\d{9,10}$
        logo_url:
          type: string
          nullable: true
          maxLength: 500
        google_map:
          type: string
          nullable: true
          maxLength: 30
        zalo_qr_url:
          type: string
          nullable: true
          maxLength: 500
          pattern: ^https?://
        facebook_link:
          type: string
          nullable: true
          maxLength: 500
          pattern: ^https?://
        messenger_link:
          type: string
          nullable: true
          maxLength: 500
          pattern: ^https?://
    Lead:
      type: object
      required: [id, owner_name, shop_name, phone, email, desired_plan, status, created_at, updated_at]
      properties:
        id:
          type: string
        owner_name:
          type: string
          minLength: 1
          maxLength: 120
        shop_name:
          type: string
          minLength: 1
          maxLength: 120
        phone:
          type: string
          maxLength: 15
          pattern: ^\\+84\\d{9,10}$
        email:
          type: string
          format: email
          maxLength: 120
        desired_plan:
          $ref: '#/components/schemas/PlanType'
        note:
          type: string
          nullable: true
          maxLength: 300
        status:
          $ref: '#/components/schemas/LeadStatus'
        created_at:
          type: string
        updated_at:
          type: string
    Category:
      type: object
      required: [id, store_id, name, is_visible, sort_order, created_at, updated_at]
      properties:
        id:
          type: string
        store_id:
          type: string
        name:
          type: string
          minLength: 1
          maxLength: 120
        is_visible:
          type: integer
          enum: [0, 1]
        sort_order:
          type: integer
        created_at:
          type: string
        updated_at:
          type: string
    Service:
      type: object
      required: [id, store_id, category_id, name, price_type, is_visible, sort_order, created_at, updated_at]
      properties:
        id:
          type: string
        store_id:
          type: string
        category_id:
          type: string
        name:
          type: string
          minLength: 1
          maxLength: 120
        description:
          type: string
          nullable: true
          maxLength: 300
        price_type:
          type: string
          enum: [price, contact]
        price_value:
          type: integer
          nullable: true
        thumbnail_url:
          type: string
          nullable: true
        is_visible:
          type: integer
          enum: [0, 1]
        sort_order:
          type: integer
        created_at:
          type: string
        updated_at:
          type: string
    CategoryWithServices:
      allOf:
        - $ref: '#/components/schemas/Category'
        - type: object
          required: [services]
          properties:
            services:
              type: array
              items:
                $ref: '#/components/schemas/Service'
    MenuView:
      type: object
      required: [store, categories]
      properties:
        store:
          $ref: '#/components/schemas/StoreSysView'
        categories:
          type: array
          items:
            $ref: '#/components/schemas/CategoryWithServices'
    Promotion:
      type: object
      required: [store_id, title, description, start_date, end_date, is_active, created_at, updated_at]
      properties:
        store_id:
          type: string
        title:
          type: string
        description:
          type: string
        start_date:
          type: string
          format: date
        end_date:
          type: string
          format: date
        is_active:
          type: integer
          enum: [0, 1]
        created_at:
          type: string
        updated_at:
          type: string
    StoreMessageTemplate:
      type: object
      required: [store_id, template_text, created_at, updated_at]
      properties:
        store_id:
          type: string
        template_text:
          type: string
          maxLength: 3000
          example: |-
            Xin chào {STORE_NAME},

            Tôi muốn được tư vấn các dịch vụ sau:

            {SELECTED_SERVICES}

            {PROMOTION}

            Nhờ shop tư vấn giúp tôi thêm thông tin và thời gian phù hợp.
            Cảm ơn shop!

            Nguồn: khachquen.vn
        created_at:
          type: string
        updated_at:
          type: string
    StoreImage:
      type: object
      required: [id, store_id, image_url, sort_order, created_at]
      properties:
        id:
          type: string
        store_id:
          type: string
        image_url:
          type: string
          maxLength: 500
        sort_order:
          type: integer
          minimum: 0
          maximum: 9999
        created_at:
          type: string
    ApiItemResponse_Health:
      type: object
      required: [data]
      properties:
        data:
          type: object
          required: [ok]
          properties:
            ok:
              type: boolean
    ApiItemResponse_Login:
      type: object
      required: [data]
      properties:
        data:
          type: object
          required: [access_token, token_type]
          properties:
            access_token:
              type: string
            token_type:
              type: string
              example: Bearer
    ApiItemResponse_Me:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/Me'
    ApiListResponse_Store:
      type: object
      required: [data, meta]
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/StoreSysView'
        meta:
          $ref: '#/components/schemas/MetaPage'
    ApiListResponse_Lead:
      type: object
      required: [data, meta]
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/Lead'
        meta:
          $ref: '#/components/schemas/MetaPage'
    ApiListResponse_StoreImage:
      type: object
      required: [data, meta]
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/StoreImage'
        meta:
          $ref: '#/components/schemas/MetaPage'
    ApiItemResponse_Store:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/StoreSysView'
    ApiItemResponse_Menu:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/MenuView'
    ApiItemResponse_Category:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/Category'
    ApiItemResponse_Service:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/Service'
    ApiItemResponse_Promotion:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/Promotion'
    ApiItemResponse_StoreMessageTemplate:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/StoreMessageTemplate'
    BatchCreateServicesRequest:
      type: object
      required: [items]
      properties:
        items:
          type: array
          minItems: 1
          maxItems: 100
          items:
            type: object
            required: [name, price_type]
            properties:
              name:
                type: string
              description:
                type: string
                nullable: true
              price_type:
                type: string
                enum: [price, contact]
              price_value:
                type: integer
                nullable: true
              thumbnail_url:
                type: string
                nullable: true
              is_visible:
                type: integer
                enum: [0, 1]
                nullable: true
              sort_order:
                type: integer
                nullable: true
            additionalProperties: false
      additionalProperties: false
    ApiItemResponse_BatchCreateServices:
      type: object
      required: [data]
      properties:
        data:
          type: object
          required: [created]
          properties:
            created:
              type: array
              items:
                $ref: '#/components/schemas/Service'
    ApiItemResponse_BatchCreateStoreImages:
      type: object
      required: [data]
      properties:
        data:
          type: object
          required: [created]
          properties:
            created:
              type: array
              items:
                $ref: '#/components/schemas/StoreImage'
    UploadImageResult:
      type: object
      required: [id, sort_order, created_at]
      properties:
        id:
          type: string
        sort_order:
          type: integer
        created_at:
          type: string
    UploadResult:
      type: object
      required: [scope, storeId, objectKey, url, contentType, fileSize]
      properties:
        scope:
          type: string
          enum: [store.logo, store.image, service.thumb]
        storeId:
          type: string
        serviceId:
          type: string
          nullable: true
        objectKey:
          type: string
        url:
          type: string
        contentType:
          type: string
          enum: [image/jpeg, image/png, image/webp]
        fileSize:
          type: integer
        image:
          $ref: '#/components/schemas/UploadImageResult'
          nullable: true
    ApiItemResponse_Upload:
      type: object
      required: [data]
      properties:
        data:
          $ref: '#/components/schemas/UploadResult'
    LoginRequest:
      type: object
      required: [email, password]
      properties:
        email:
          type: string
          format: email
        password:
          type: string
          minLength: 8
      additionalProperties: false
    LogoutRequest:
      type: object
      properties: {}
      additionalProperties: false
    UploadRequest:
      type: object
      required: [scope, storeId, file]
      properties:
        scope:
          type: string
          enum: [store.logo, store.image, service.thumb]
        storeId:
          type: string
        serviceId:
          type: string
          nullable: true
        file:
          type: string
          format: binary
      additionalProperties: false
    CreateStoreRequest:
      type: object
      required: [name, owner_email, plan_type]
      properties:
        name:
          type: string
          minLength: 2
          maxLength: 120
        owner_email:
          type: string
          format: email
          maxLength: 120
        plan_type:
          $ref: '#/components/schemas/PlanType'
        plus_start_date:
          type: string
          nullable: true
        plus_end_date:
          type: string
          nullable: true
      additionalProperties: false
    UpdateStoreRequest:
      type: object
      properties:
        name:
          type: string
          minLength: 2
          maxLength: 120
          nullable: true
        plan_type:
          $ref: '#/components/schemas/PlanType'
        plus_start_date:
          type: string
          nullable: true
        plus_end_date:
          type: string
          nullable: true
        status:
          $ref: '#/components/schemas/StoreStatus'
        description:
          type: string
          nullable: true
          maxLength: 300
        phone:
          type: string
          nullable: true
          maxLength: 15
          pattern: ^\\+84\\d{9,10}$
        logo_url:
          type: string
          nullable: true
          maxLength: 500
        google_map:
          type: string
          nullable: true
          maxLength: 30
        zalo_qr_url:
          type: string
          nullable: true
          maxLength: 500
          pattern: ^https?://
        facebook_link:
          type: string
          nullable: true
          maxLength: 500
          pattern: ^https?://
        messenger_link:
          type: string
          nullable: true
          maxLength: 500
          pattern: ^https?://
      additionalProperties: false
    SetStoreOwnerRequest:
      type: object
      required: [owner_email]
      properties:
        owner_email:
          type: string
          format: email
          maxLength: 120
      additionalProperties: false
    UpdateLeadStatusRequest:
      type: object
      required: [status]
      properties:
        status:
          $ref: '#/components/schemas/LeadStatus'
      additionalProperties: false
    CreateCategoryRequest:
      type: object
      required: [name]
      properties:
        name:
          type: string
        is_visible:
          type: integer
          enum: [0, 1]
          nullable: true
        sort_order:
          type: integer
          nullable: true
      additionalProperties: false
    UpdateCategoryRequest:
      type: object
      properties:
        name:
          type: string
          nullable: true
        is_visible:
          type: integer
          enum: [0, 1]
          nullable: true
        sort_order:
          type: integer
          nullable: true
      additionalProperties: false
    UpdateServiceRequest:
      type: object
      properties:
        name:
          type: string
          nullable: true
        description:
          type: string
          nullable: true
        price_type:
          type: string
          enum: [price, contact]
          nullable: true
        price_value:
          type: integer
          nullable: true
        thumbnail_url:
          type: string
          nullable: true
        is_visible:
          type: integer
          enum: [0, 1]
          nullable: true
        sort_order:
          type: integer
          nullable: true
        category_id:
          type: string
          nullable: true
      additionalProperties: false
    CreateStoreImagesRequest:
      type: object
      required: [items]
      properties:
        items:
          type: array
          minItems: 1
          maxItems: 3
          items:
            type: object
            required: [image_url]
            properties:
              image_url:
                type: string
                maxLength: 500
              sort_order:
                type: integer
                minimum: 0
                maximum: 9999
                nullable: true
            additionalProperties: false
      additionalProperties: false
    ReorderStoreImagesRequest:
      type: object
      required: [items]
      properties:
        items:
          type: array
          minItems: 1
          maxItems: 3
          items:
            type: object
            required: [id, sort_order]
            properties:
              id:
                type: string
              sort_order:
                type: integer
                minimum: 0
                maximum: 9999
            additionalProperties: false
      additionalProperties: false
    UpsertPromotionRequest:
      type: object
      required: [title, description, start_date, end_date, is_active]
      properties:
        title:
          type: string
        description:
          type: string
        start_date:
          type: string
          format: date
        end_date:
          type: string
          format: date
        is_active:
          type: integer
          enum: [0, 1]
      additionalProperties: false
    UpsertStoreMessageTemplateRequest:
      type: object
      properties:
        template_text:
          type: string
          maxLength: 3000
          description: Optional. If omitted, API uses default template.
      additionalProperties: false
  responses:
    Unauthorized:
      description: Unauthorized
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    Forbidden:
      description: Forbidden
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    NotFound:
      description: Not Found
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    ValidationError:
      description: Validation Error
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
    Conflict:
      description: Conflict
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/ApiError'
paths:
  /health:
    get:
      tags: [Health]
      summary: Health check
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Health'
  /auth/login:
    post:
      tags: [Auth]
      summary: Login (JWT)
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoginRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Login'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '422':
          $ref: '#/components/responses/ValidationError'
  /auth/logout:
    post:
      tags: [Auth]
      summary: Logout (stateless in V1)
      security:
        - bearerAuth: []
      requestBody:
        required: false
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LogoutRequest'
      responses:
        '204':
          description: No Content
        '401':
          $ref: '#/components/responses/Unauthorized'
  /me:
    get:
      tags: [Auth]
      summary: Get current sys user
      security:
        - bearerAuth: []
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Me'
        '401':
          $ref: '#/components/responses/Unauthorized'
  /uploads:
    post:
      tags: [Uploads]
      summary: Upload and resize image, then bind to store/service
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          multipart/form-data:
            schema:
              $ref: '#/components/schemas/UploadRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Upload'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores:
    get:
      tags: [Stores]
      summary: List stores (search/pagination)
      security:
        - bearerAuth: []
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiListResponse_Store'
        '401':
          $ref: '#/components/responses/Unauthorized'
    post:
      tags: [Stores]
      summary: Create store (and set owner)
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateStoreRequest'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Store'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{id}:
    get:
      tags: [Stores]
      summary: Get store by id
      security:
        - bearerAuth: []
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Store'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
    put:
      tags: [Stores]
      summary: Update store (name/plan/status/dates + store profile fields)
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateStoreRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Store'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{id}/owner:
    put:
      tags: [Stores]
      summary: Set/replace store owner (email)
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SetStoreOwnerRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Store'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/ValidationError'
  /leads:
    get:
      tags: [Leads]
      summary: List leads (search/pagination)
      security:
        - bearerAuth: []
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiListResponse_Lead'
        '401':
          $ref: '#/components/responses/Unauthorized'
  /leads/{id}:
    get:
      tags: [Leads]
      summary: Get lead by id
      security:
        - bearerAuth: []
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                type: object
                required: [data]
                properties:
                  data:
                    $ref: '#/components/schemas/Lead'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
  /leads/{id}/status:
    put:
      tags: [Leads]
      summary: Update lead status
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateLeadStatusRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                type: object
                required: [data]
                properties:
                  data:
                    $ref: '#/components/schemas/Lead'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/menu:
    get:
      tags: [Menu]
      summary: Get full menu for a store (categories + services)
      security:
        - bearerAuth: []
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Menu'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
  /stores/{storeId}/categories:
    post:
      tags: [Menu]
      summary: Create a category in store
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateCategoryRequest'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Category'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/categories/{categoryId}:
    put:
      tags: [Menu]
      summary: Update a category (partial)
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateCategoryRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Category'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/categories/{categoryId}/services:batchCreate:
    post:
      tags: [Menu]
      summary: Batch create services in a category (1..N items)
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/BatchCreateServicesRequest'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_BatchCreateServices'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/services/{serviceId}:
    put:
      tags: [Menu]
      summary: Update a service (partial)
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateServiceRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Service'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/promotion:
    get:
      tags: [Promotions]
      summary: Get promotion config for a store (0..1 per store)
      security:
        - bearerAuth: []
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Promotion'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
    put:
      tags: [Promotions]
      summary: Upsert promotion config for a store
      security:
        - bearerAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpsertPromotionRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_Promotion'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/message-template:
    get:
      tags: [MessageTemplates]
      summary: Get message template for a store
      security:
        - bearerAuth: []
      parameters:
        - in: path
          name: storeId
          required: true
          schema:
            type: string
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_StoreMessageTemplate'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
    put:
      tags: [MessageTemplates]
      summary: Upsert message template for a store
      security:
        - bearerAuth: []
      parameters:
        - in: path
          name: storeId
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpsertStoreMessageTemplateRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_StoreMessageTemplate'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/store-images:
    get:
      tags: [StoreImages]
      summary: List store images (sorted by sort_order asc)
      security:
        - bearerAuth: []
      parameters:
        - in: path
          name: storeId
          required: true
          schema:
            type: string
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiListResponse_StoreImage'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
    post:
      tags: [StoreImages]
      summary: Add 1..N images to a store (total images must be <= 3)
      security:
        - bearerAuth: []
      parameters:
        - in: path
          name: storeId
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateStoreImagesRequest'
      responses:
        '201':
          description: Created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiItemResponse_BatchCreateStoreImages'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '409':
          $ref: '#/components/responses/Conflict'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/store-images:reorder:
    put:
      tags: [StoreImages]
      summary: Reorder store images (update sort_order)
      security:
        - bearerAuth: []
      parameters:
        - in: path
          name: storeId
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ReorderStoreImagesRequest'
      responses:
        '200':
          description: OK
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApiListResponse_StoreImage'
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
        '422':
          $ref: '#/components/responses/ValidationError'
  /stores/{storeId}/store-images/{imageId}:
    delete:
      tags: [StoreImages]
      summary: Delete one store image
      security:
        - bearerAuth: []
      parameters:
        - in: path
          name: storeId
          required: true
          schema:
            type: string
        - in: path
          name: imageId
          required: true
          schema:
            type: string
      responses:
        '204':
          description: No Content
        '401':
          $ref: '#/components/responses/Unauthorized'
        '404':
          $ref: '#/components/responses/NotFound'
`;
