declare namespace Express {
  namespace Multer {
    interface File {
      fieldname: string;
      originalname: string;
      encoding: string;
      mimetype: string;
      size: number;
      buffer: Buffer;
    }
  }

  interface Request {
    file?: Multer.File;
  }
}

declare module 'multer' {
  import type { Request, RequestHandler } from 'express';

  namespace multer {
    type File = Express.Multer.File;

    type ErrorCode =
      | 'LIMIT_PART_COUNT'
      | 'LIMIT_FILE_SIZE'
      | 'LIMIT_FILE_COUNT'
      | 'LIMIT_FIELD_KEY'
      | 'LIMIT_FIELD_VALUE'
      | 'LIMIT_FIELD_COUNT'
      | 'LIMIT_UNEXPECTED_FILE';

    class MulterError extends Error {
      code: ErrorCode;
      field?: string;
      constructor(code: ErrorCode, field?: string);
    }

    interface StorageEngine {}

    interface FileFilterCallback {
      (error: null, acceptFile: boolean): void;
      (error: Error): void;
    }

    interface Options {
      storage?: StorageEngine;
      limits?: {
        fieldNameSize?: number;
        fieldSize?: number;
        fields?: number;
        fileSize?: number;
        files?: number;
        parts?: number;
        headerPairs?: number;
      };
      fileFilter?: (req: Request, file: Express.Multer.File, callback: FileFilterCallback) => void;
    }

    interface Multer {
      single(fieldName: string): RequestHandler;
      array(fieldName: string, maxCount?: number): RequestHandler;
      fields(fields: readonly { name: string; maxCount?: number }[]): RequestHandler;
      none(): RequestHandler;
      any(): RequestHandler;
    }

    function memoryStorage(): StorageEngine;
  }

  function multer(options?: multer.Options): multer.Multer;
  export = multer;
}
