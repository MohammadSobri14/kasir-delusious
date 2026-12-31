package handler

import (
	"errors"
	"time"

	"github.com/gofiber/fiber/v3"
)

const (
	CodeUnauthorized        = "UNAUTHORIZED"
	CodeInvalidToken        = "INVALID_TOKEN"
	CodeUserNotRegistered   = "USER_NOT_REGISTERED"
	CodeForbidden           = "FORBIDDEN"
	CodeValidationError     = "VALIDATION_ERROR"
	CodeNotFound            = "NOT_FOUND"
	CodeInsufficientStock   = "INSUFFICIENT_STOCK"
	CodeIdempotencyConflict = "IDEMPOTENCY_CONFLICT"
	CodeCashierNotOpen      = "CASHIER_NOT_OPEN"
	CodeDBDown              = "DB_DOWN"
	CodeInternalError       = "INTERNAL_ERROR"
)

type ErrorBody struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

type MetaBody struct {
	Timestamp time.Time `json:"timestamp"`
}

type Envelope struct {
	Success bool       `json:"success"`
	Data    any        `json:"data,omitempty"`
	Error   *ErrorBody `json:"error,omitempty"`
	Meta    *MetaBody  `json:"meta,omitempty"`
}

func OK(c fiber.Ctx, status int, data any) error {
	return c.Status(status).JSON(Envelope{
		Success: true,
		Data:    data,
		Meta:    &MetaBody{Timestamp: time.Now().UTC()},
	})
}

func Fail(c fiber.Ctx, status int, code, message string) error {
	return c.Status(status).JSON(Envelope{
		Success: false,
		Error: &ErrorBody{
			Code:    code,
			Message: message,
		},
		Meta: &MetaBody{Timestamp: time.Now().UTC()},
	})
}

func ErrorHandler(c fiber.Ctx, err error) error {
	var fe *fiber.Error
	if errors.As(err, &fe) {
		code := CodeInternalError
		msg := "Terjadi kesalahan pada permintaan."
		switch fe.Code {
		case fiber.StatusBadRequest:
			code = CodeValidationError
			msg = "Format permintaan tidak valid."
		case fiber.StatusUnauthorized:
			code = CodeUnauthorized
			msg = "Sesi login tidak valid."
		case fiber.StatusForbidden:
			code = CodeForbidden
			msg = "Anda tidak memiliki izin untuk aksi ini."
		case fiber.StatusNotFound:
			code = CodeNotFound
			msg = "Data atau endpoint tidak ditemukan."
		}
		return Fail(c, fe.Code, code, msg)
	}
	return Fail(c, fiber.StatusInternalServerError, CodeInternalError, "Terjadi gangguan pada server. Silakan coba lagi.")
}
