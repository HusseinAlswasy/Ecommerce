import multer from "multer";
import { tmpdir } from "node:os";
import { multerEnum, storeEnum } from "../enum/multer.enum.js";
import { BadRequestException } from "@nestjs/common";

const multerCloud = ({
  store_type = storeEnum.memory,
  customTypes = multerEnum.image,
}: {
  store_type?: storeEnum;
  customTypes?: string[];
}) => {
  const storage =
    store_type == storeEnum.memory
      ? multer.memoryStorage()
      : multer.diskStorage({
          destination: tmpdir(),
          filename: (req, file, cb) => {
            const uniqueSuffix =
              Date.now() + "-" + Math.round(Math.random() * 1e9);
            cb(null, uniqueSuffix + "-" + file.fieldname);
          },
        });

  function fileFilter(
    req: Express.Request,
    file: Express.Multer.File,
    cb: Function,
  ) {
    if (customTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestException("Only image files are allowed!"));
    }
  }
  return {storage, fileFilter};
};

export default multerCloud;